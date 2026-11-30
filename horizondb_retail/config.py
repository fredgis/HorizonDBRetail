"""Settings come from environment variables or from a .env file next to the package.

On your machine, copy .env.example to .env at the repository root. In Fabric,
scripts/publish_fabric.py writes the same settings to Files/.env in the lakehouse, next to a
copy of this package. Nothing in this module holds a tenant, a host name or a key.
"""
from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = "horizon_sample"


def _load_env_file(path: Path) -> None:
    """Minimal .env reader: KEY=VALUE lines, # comments, existing variables win."""
    if not path.is_file():
        return
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_env_file(ROOT / ".env")


def setting(name: str, default: str | None = None, required: bool = False) -> str | None:
    value = os.getenv(name) or default
    if required and not value:
        raise RuntimeError(f"{name} is not set. Add it to your environment or to .env (see .env.example).")
    return value


# Microsoft Entra (local runs only)
TENANT_ID = setting("AZURE_TENANT_ID")

# Fabric workspace and items
FABRIC_WORKSPACE_ID = setting("FABRIC_WORKSPACE_ID")
FABRIC_FOLDER_NAME = setting("FABRIC_FOLDER_NAME", "HorizonDemo")
FABRIC_DATABASE_NAME = setting("FABRIC_DATABASE_NAME", "HorizonRetail")
FABRIC_LAKEHOUSE_NAME = setting("FABRIC_LAKEHOUSE_NAME", "HorizonRetailLake")

# PostgreSQL connection to Fabric HorizonDB
PG_HOST = setting("HORIZONDB_HOST")
PG_DATABASE = setting("HORIZONDB_DATABASE", "postgres")
PG_PORT = int(setting("HORIZONDB_PORT", "5432"))

# Microsoft Foundry models
AI_ENDPOINT = setting("AZURE_AI_ENDPOINT")
CHAT_DEPLOYMENT = setting("AZURE_AI_CHAT_DEPLOYMENT", "gpt-6-luna")
EMBEDDING_DEPLOYMENT = setting("AZURE_AI_EMBEDDING_DEPLOYMENT", "text-embedding-3-large")
EMBEDDING_DIMENSIONS = int(setting("AZURE_AI_EMBEDDING_DIMENSIONS", "1536"))
DECISION_DEPLOYMENT = setting("AZURE_AI_DECISION_DEPLOYMENT", "Decision-1.1")

# Settings copied to Fabric by scripts/publish_fabric.py (never the tenant or local paths)
FABRIC_SETTINGS = [
    "FABRIC_WORKSPACE_ID", "FABRIC_FOLDER_NAME", "FABRIC_DATABASE_NAME", "FABRIC_LAKEHOUSE_NAME",
    "HORIZONDB_HOST", "HORIZONDB_DATABASE", "HORIZONDB_PORT",
    "AZURE_AI_ENDPOINT", "AZURE_AI_CHAT_DEPLOYMENT", "AZURE_AI_EMBEDDING_DEPLOYMENT",
    "AZURE_AI_EMBEDDING_DIMENSIONS", "AZURE_AI_DECISION_DEPLOYMENT",
]
