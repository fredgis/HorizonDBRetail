"""Publish the notebooks to Fabric, next to the HorizonRetail database, and optionally run them.

What it does, all in the Fabric folder named by FABRIC_FOLDER_NAME (HorizonDemo by default):

1. creates the lakehouse FABRIC_LAKEHOUSE_NAME if it does not exist,
2. copies the horizondb_retail package to Files/horizondb_retail and writes Files/.env with the
   settings the notebooks need (host, database, Foundry endpoint and deployments),
3. creates or updates one Fabric Python notebook per file in notebooks/, with that lakehouse
   attached as the default lakehouse.

    python scripts/publish_fabric.py                      # publish everything
    python scripts/publish_fabric.py --run                # publish, then run all notebooks
    python scripts/publish_fabric.py 08_azure_cdc --run   # publish and run only the named ones
"""
from __future__ import annotations

import base64
import json
import sys
import time
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from horizondb_retail import auth, config  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
API = "https://api.fabric.microsoft.com/v1"
ONELAKE = "https://onelake.dfs.fabric.microsoft.com"

# 01 adds the data the others read; 04 uses the ticket embeddings from 03; 08 waits for the mirror.
RUN_ORDER = [
    ["01_add_data"],
    ["02_vector", "03_pg_diskann", "05_azure_ai", "06_pg_durable", "07_pg_fabric_fdw",
     "09_pg_qs", "10_pg_stat_statements", "11_pg_trgm", "12_decision_triage"],
    ["04_pg_textsearch", "08_azure_cdc"],
]

PYTHON_NOTEBOOK = {
    "kernel_info": {"name": "jupyter", "jupyter_kernel_name": "python3.11"},
    "kernelspec": {"name": "jupyter", "display_name": "Jupyter"},
    "language_info": {"name": "python"},
    "microsoft": {"language": "python", "language_group": "jupyter_python"},
}
PYTHON_CELL = {"microsoft": {"language": "python", "language_group": "jupyter_python"}}


def headers() -> dict:
    return {"Authorization": f"Bearer {auth.token(auth.FABRIC)}", "Content-Type": "application/json"}


def call(method: str, path: str, body: dict | None = None) -> dict:
    """Fabric REST call that also waits for long-running operations."""
    resp = requests.request(method, f"{API}{path}", headers=headers(), json=body, timeout=120)
    if resp.status_code == 202 and "Location" in resp.headers:
        location = resp.headers["Location"]
        while True:
            time.sleep(int(resp.headers.get("Retry-After", "3")))
            poll = requests.get(location, headers=headers(), timeout=60)
            state = poll.json().get("status") if poll.content else None
            if state == "Succeeded":
                result = requests.get(location + "/result", headers=headers(), timeout=60)
                return result.json() if result.content else {}
            if state in ("Failed", "Cancelled"):
                sys.exit(f"{method} {path} failed: {poll.text[:1000]}")
    if resp.status_code >= 400:
        sys.exit(f"{method} {path}: HTTP {resp.status_code} {resp.text[:1000]}")
    return resp.json() if resp.content else {}


def list_all(path: str) -> list:
    items, url = [], f"{API}{path}"
    while url:
        body = requests.get(url, headers=headers(), timeout=60).json()
        items.extend(body.get("value", []))
        url = body.get("continuationUri")
    return items


def ensure_folder(workspace: str) -> str:
    for folder in list_all(f"/workspaces/{workspace}/folders"):
        if folder["displayName"] == config.FABRIC_FOLDER_NAME and not folder.get("parentFolderId"):
            return folder["id"]
    return call("POST", f"/workspaces/{workspace}/folders", {"displayName": config.FABRIC_FOLDER_NAME})["id"]


def ensure_lakehouse(workspace: str, folder_id: str) -> str:
    for lakehouse in list_all(f"/workspaces/{workspace}/lakehouses"):
        if lakehouse["displayName"] == config.FABRIC_LAKEHOUSE_NAME:
            return lakehouse["id"]
    body = {"displayName": config.FABRIC_LAKEHOUSE_NAME, "folderId": folder_id,
            "description": "Helper package and settings for the HorizonRetail notebooks"}
    return call("POST", f"/workspaces/{workspace}/lakehouses", body)["id"]


def upload(workspace: str, lakehouse_id: str, path: str, content: bytes) -> None:
    """Write one file to the lakehouse Files area through the OneLake (ADLS Gen2) API."""
    url = f"{ONELAKE}/{workspace}/{lakehouse_id}/Files/{path}"
    auth_header = {"Authorization": f"Bearer {auth.token(auth.STORAGE)}"}
    requests.put(f"{url}?resource=file", headers=auth_header, timeout=60).raise_for_status()
    if content:
        requests.patch(f"{url}?action=append&position=0", data=content, timeout=120,
                       headers={**auth_header, "Content-Type": "application/octet-stream"}).raise_for_status()
    requests.patch(f"{url}?action=flush&position={len(content)}", headers=auth_header, timeout=60).raise_for_status()


def fabric_notebook(path: Path, workspace: str, lakehouse_id: str) -> dict:
    notebook = json.loads(path.read_text(encoding="utf-8"))
    notebook["metadata"] = {
        **PYTHON_NOTEBOOK,
        "dependencies": {"lakehouse": {
            "default_lakehouse": lakehouse_id,
            "default_lakehouse_name": config.FABRIC_LAKEHOUSE_NAME,
            "default_lakehouse_workspace_id": workspace,
            "known_lakehouses": [{"id": lakehouse_id}],
        }},
    }
    for cell in notebook["cells"]:
        if cell["cell_type"] == "code":
            cell["metadata"] = PYTHON_CELL
            cell["outputs"] = []
            cell["execution_count"] = None
    payload = base64.b64encode(json.dumps(notebook).encode("utf-8")).decode("ascii")
    return {"format": "ipynb", "parts": [{"path": "notebook-content.ipynb", "payload": payload, "payloadType": "InlineBase64"}]}


def publish(only: list[str]) -> tuple[str, dict]:
    workspace = config.setting("FABRIC_WORKSPACE_ID", required=True)
    folder_id = ensure_folder(workspace)
    lakehouse_id = ensure_lakehouse(workspace, folder_id)
    print(f"Lakehouse {config.FABRIC_LAKEHOUSE_NAME} ready")

    for module in sorted((ROOT / "horizondb_retail").glob("*.py")):
        upload(workspace, lakehouse_id, f"horizondb_retail/{module.name}", module.read_bytes())
    settings = "\n".join(f"{name}={config.setting(name)}" for name in config.FABRIC_SETTINGS if config.setting(name))
    upload(workspace, lakehouse_id, ".env", (settings + "\n").encode("utf-8"))
    print("Package and settings copied to Files/")

    existing = {nb["displayName"]: nb["id"] for nb in list_all(f"/workspaces/{workspace}/notebooks")}
    ids = {}
    for path in sorted((ROOT / "notebooks").glob("*.ipynb")):
        name = path.stem
        if only and name not in only:
            if name in existing:
                ids[name] = existing[name]
            continue
        definition = fabric_notebook(path, workspace, lakehouse_id)
        if name in existing:
            call("POST", f"/workspaces/{workspace}/notebooks/{existing[name]}/updateDefinition", {"definition": definition})
            ids[name] = existing[name]
            print(f"Updated  {name}")
        else:
            ids[name] = call("POST", f"/workspaces/{workspace}/notebooks",
                             {"displayName": name, "folderId": folder_id, "definition": definition})["id"]
            print(f"Created  {name}")
    return workspace, ids


def run(workspace: str, ids: dict, only: list[str]) -> bool:
    """Run the notebooks as Fabric jobs, wave by wave, and report each status."""
    ok = True
    for wave in RUN_ORDER:
        names = [n for n in wave if n in ids and (not only or n in only)]
        jobs = {}
        for name in names:
            resp = requests.post(f"{API}/workspaces/{workspace}/items/{ids[name]}/jobs/instances?jobType=RunNotebook",
                                 headers=headers(), json={}, timeout=60)
            if resp.status_code != 202:
                print(f"{name}: could not start ({resp.status_code} {resp.text[:300]})")
                ok = False
                continue
            jobs[name] = (resp.headers["Location"], time.time())
            print(f"Started  {name}")
        while jobs:
            time.sleep(15)
            for name, (location, started) in list(jobs.items()):
                state = requests.get(location, headers=headers(), timeout=60).json()
                status = state.get("status")
                if status in ("Completed", "Failed", "Cancelled", "Deduped"):
                    reason = (state.get("failureReason") or {}).get("message", "")
                    print(f"{status:9} {name} in {time.time() - started:.0f} s {reason[:600]}")
                    ok &= status == "Completed"
                    del jobs[name]
    return ok


if __name__ == "__main__":
    selected = [a for a in sys.argv[1:] if not a.startswith("--")]
    workspace_id, notebook_ids = publish(selected)
    if "--run" in sys.argv:
        sys.exit(0 if run(workspace_id, notebook_ids, selected) else 1)
