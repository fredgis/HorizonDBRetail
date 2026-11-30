"""Microsoft Entra credentials shared by the scripts and the notebooks.

The Azure CLI session comes first (az login --use-device-code works well on shared machines),
then the usual DefaultAzureCredential chain.
"""
from __future__ import annotations

import base64
import json
from functools import lru_cache

from azure.identity import AzureCliCredential, ChainedTokenCredential, DefaultAzureCredential

from . import config

FABRIC_SCOPE = "https://api.fabric.microsoft.com/.default"
POSTGRES_SCOPE = "https://ossrdbms-aad.database.windows.net/.default"
# pg_fabric_fdw forwards the session token to Fabric, which expects this audience.
FABRIC_DATA_SCOPE = "https://analysis.windows.net/powerbi/api/.default"
AI_SCOPE = "https://ai.azure.com/.default"


@lru_cache(maxsize=1)
def credential() -> ChainedTokenCredential:
    return ChainedTokenCredential(
        AzureCliCredential(tenant_id=config.TENANT_ID),
        DefaultAzureCredential(exclude_shared_token_cache_credential=True),
    )


def token(scope: str) -> str:
    return credential().get_token(scope).token


def token_provider(scope: str):
    """Callable that returns a fresh bearer token, for SDKs that accept one."""
    return lambda: token(scope)


def principal_name(access_token: str) -> str:
    """User principal name carried by a token. PostgreSQL uses it as the role name."""
    segment = access_token.split(".")[1]
    claims = json.loads(base64.urlsafe_b64decode(segment + "=" * (-len(segment) % 4)))
    return claims.get("upn") or claims.get("unique_name") or claims.get("preferred_username")
