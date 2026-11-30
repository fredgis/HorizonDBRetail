"""Microsoft Entra tokens, obtained the same way on your machine and in a Fabric notebook.

Two audiences cover the whole project:

* FABRIC (the Power BI audience): the Fabric REST API and the PostgreSQL connection.
  Fabric HorizonDB accepts this token as the database password, and pg_fabric_fdw passes
  it on to read OneLake, so a single connection can do everything.
* AI (the Cognitive Services audience): Microsoft Foundry models, both the OpenAI-compatible
  endpoint and Decision-1.1.

Inside a Fabric notebook the tokens come from notebookutils. On your machine they come from
the Azure CLI session first, then from DefaultAzureCredential.
"""
from __future__ import annotations

import base64
import json
import time
from functools import lru_cache

from . import config

FABRIC = "fabric"
AI = "ai"
STORAGE = "storage"

_LOCAL_SCOPES = {
    FABRIC: "https://analysis.windows.net/powerbi/api/.default",
    AI: "https://cognitiveservices.azure.com/.default",
    STORAGE: "https://storage.azure.com/.default",
}
_NOTEBOOKUTILS_AUDIENCES = {
    FABRIC: "pbi",
    AI: "https://cognitiveservices.azure.com",
    STORAGE: "storage",
}
_cache: dict[str, tuple[str, float]] = {}


@lru_cache(maxsize=1)
def in_fabric() -> bool:
    try:
        import notebookutils  # noqa: F401  (only exists inside Fabric)
        return True
    except ImportError:
        return False


@lru_cache(maxsize=1)
def _credential():
    from azure.identity import AzureCliCredential, ChainedTokenCredential, DefaultAzureCredential

    return ChainedTokenCredential(
        AzureCliCredential(tenant_id=config.TENANT_ID),
        DefaultAzureCredential(exclude_shared_token_cache_credential=True),
    )


def _claims(access_token: str) -> dict:
    segment = access_token.split(".")[1]
    return json.loads(base64.urlsafe_b64decode(segment + "=" * (-len(segment) % 4)))


def token(audience: str) -> str:
    """Bearer token for FABRIC, AI or STORAGE, reused until five minutes before it expires."""
    cached = _cache.get(audience)
    if cached and cached[1] - time.time() > 300:
        return cached[0]
    if in_fabric():
        import notebookutils

        value = notebookutils.credentials.getToken(_NOTEBOOKUTILS_AUDIENCES[audience])
    else:
        value = _credential().get_token(_LOCAL_SCOPES[audience]).token
    _cache[audience] = (value, float(_claims(value).get("exp", time.time() + 600)))
    return value


def token_provider(audience: str):
    """Callable that returns a valid token, for SDKs that refresh it themselves."""
    return lambda: token(audience)


def principal_name(access_token: str) -> str:
    """User principal name carried by a token. PostgreSQL uses it as the role name."""
    claims = _claims(access_token)
    return claims.get("upn") or claims.get("unique_name") or claims.get("preferred_username")
