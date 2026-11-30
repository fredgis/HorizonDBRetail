"""Settings come from environment variables or from a local .env file that git ignores.

Copy .env.example to .env and fill in your own values. Nothing in this module holds a
tenant, a host name or a key.
"""
from __future__ import annotations

import os
from pathlib import Path

try:
    from dotenv import load_dotenv
except ImportError:  # python-dotenv is optional
    load_dotenv = None

ROOT = Path(__file__).resolve().parent.parent
if load_dotenv:
    load_dotenv(ROOT / ".env")

SCHEMA = "horizon_sample"


def setting(name: str, default: str | None = None, required: bool = False) -> str | None:
    value = os.getenv(name) or default
    if required and not value:
        raise RuntimeError(f"{name} is not set. Add it to your environment or to .env (see .env.example).")
    return value


# Microsoft Entra
TENANT_ID = setting("AZURE_TENANT_ID")

# Fabric workspace and items (used by scripts/provision.py)
FABRIC_WORKSPACE_ID = setting("FABRIC_WORKSPACE_ID")
FABRIC_FOLDER_NAME = setting("FABRIC_FOLDER_NAME", "HorizonDemo")
FABRIC_DATABASE_NAME = setting("FABRIC_DATABASE_NAME", "HorizonRetail")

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
