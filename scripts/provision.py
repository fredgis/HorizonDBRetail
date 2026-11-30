"""Create the HorizonDemo folder and the HorizonRetail Fabric HorizonDB database.

Uses only documented Fabric REST APIs (Folders and PostgreSQLDatabase items).
Safe to run again: it reuses the folder and the database when they already exist.

    python scripts/provision.py                    # empty database, schema applied by load_data.py
    python scripts/provision.py --with-definition  # also send the pgschema definition
"""
from __future__ import annotations

import base64
import io
import json
import sys
import time
import zipfile
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from horizondb_retail import auth, config  # noqa: E402
from horizondb_retail.schema import SCHEMA_FILES  # noqa: E402

API = "https://api.fabric.microsoft.com/v1"
DESCRIPTION = "Fabric HorizonDB sample: horizon_sample schema (customers, products, orders) with synthetic data."


def headers() -> dict:
    return {"Authorization": f"Bearer {auth.token(auth.FABRIC_SCOPE)}", "Content-Type": "application/json"}


def fail(resp: requests.Response, what: str) -> None:
    print(json.dumps({"error": what, "status": resp.status_code, "body": resp.text[:2000]}, indent=2))
    sys.exit(1)


def list_all(url: str) -> list:
    items, next_url = [], url
    while next_url:
        resp = requests.get(next_url, headers=headers(), timeout=60)
        if resp.status_code != 200:
            fail(resp, f"GET {next_url}")
        body = resp.json()
        items.extend(body.get("value", []))
        next_url = body.get("continuationUri")
    return items


def wait_lro(resp: requests.Response) -> None:
    location = resp.headers["Location"]
    delay = int(resp.headers.get("Retry-After", "10"))
    for _ in range(90):
        time.sleep(max(delay, 5))
        poll = requests.get(location, headers=headers(), timeout=60)
        if poll.status_code not in (200, 202):
            fail(poll, "poll long-running operation")
        state = poll.json().get("status")
        print(f"  operation status: {state}", flush=True)
        if state == "Succeeded":
            return
        if state in ("Failed", "Cancelled"):
            fail(poll, "long-running operation failed")
        delay = int(poll.headers.get("Retry-After", str(delay)))
    sys.exit("Timed out waiting for the database.")


def build_definition() -> dict:
    """The schema as a Fabric pgschema item definition (a zip of SQL files)."""
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        for path, content in SCHEMA_FILES.items():
            archive.writestr(path, content.encode("utf-8"))
    payload = base64.b64encode(buffer.getvalue()).decode("ascii")
    return {
        "format": "pgschema",
        "parts": [{"path": "definition.pgschema", "payload": payload, "payloadType": "InlineBase64"}],
    }


def ensure_folder(workspace: str) -> str:
    for folder in list_all(f"{API}/workspaces/{workspace}/folders"):
        if folder["displayName"] == config.FABRIC_FOLDER_NAME and not folder.get("parentFolderId"):
            print(f"Folder exists: {config.FABRIC_FOLDER_NAME}")
            return folder["id"]
    resp = requests.post(f"{API}/workspaces/{workspace}/folders", headers=headers(),
                         json={"displayName": config.FABRIC_FOLDER_NAME}, timeout=60)
    if resp.status_code not in (200, 201):
        fail(resp, "create folder")
    print(f"Folder created: {config.FABRIC_FOLDER_NAME}")
    return resp.json()["id"]


def find_db(workspace: str) -> dict | None:
    for db in list_all(f"{API}/workspaces/{workspace}/postgreSQLDatabases"):
        if db["displayName"] == config.FABRIC_DATABASE_NAME:
            return db
    return None


def ensure_db(workspace: str, folder_id: str) -> dict:
    existing = find_db(workspace)
    if existing:
        print(f"Database exists: {config.FABRIC_DATABASE_NAME}")
        return existing
    body = {"displayName": config.FABRIC_DATABASE_NAME, "description": DESCRIPTION, "folderId": folder_id}
    # During the preview the service rejected the pgschema definition (PgSchemaRequestRejected),
    # so by default the database is created empty and load_data.py applies the schema.
    if "--with-definition" in sys.argv:
        body["definition"] = build_definition()
    resp = requests.post(f"{API}/workspaces/{workspace}/postgreSQLDatabases", headers=headers(), json=body, timeout=120)
    print(f"Create database: HTTP {resp.status_code}", flush=True)
    if resp.status_code == 202:
        wait_lro(resp)
    elif resp.status_code != 201:
        fail(resp, "create database")
    db = find_db(workspace)
    if not db:
        sys.exit("The database was not found after creation.")
    return db


def main() -> None:
    workspace = config.setting("FABRIC_WORKSPACE_ID", required=True)
    folder_id = ensure_folder(workspace)
    db = ensure_db(workspace, folder_id)
    detail = requests.get(f"{API}/workspaces/{workspace}/postgreSQLDatabases/{db['id']}", headers=headers(), timeout=60)
    if detail.status_code != 200:
        fail(detail, "get database")
    properties = detail.json().get("properties", {})
    print("Database properties (copy the server host into HORIZONDB_HOST in .env):")
    print(json.dumps(properties, indent=2))


if __name__ == "__main__":
    main()
