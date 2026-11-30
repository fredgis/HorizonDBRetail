"""PostgreSQL connection to Fabric HorizonDB with a Microsoft Entra token."""
from __future__ import annotations

import time

import psycopg

from . import auth, config


def connect(autocommit: bool = False, application_name: str = "horizondb-retail",
            scope: str = auth.POSTGRES_SCOPE) -> psycopg.Connection:
    """Open a connection as the signed-in user.

    Fabric HorizonDB accepts the database creator's Entra token as the password. The usual
    audience is https://ossrdbms-aad.database.windows.net. Queries through pg_fabric_fdw reuse
    the session token to read Fabric, so they need a Power BI audience token instead:
    connect(scope=auth.FABRIC_DATA_SCOPE).
    """
    host = config.setting("HORIZONDB_HOST", required=True)
    last_error = None
    for attempt in range(3):
        access_token = auth.token(scope)
        try:
            return psycopg.connect(
                host=host,
                port=config.PG_PORT,
                dbname=config.PG_DATABASE,
                user=auth.principal_name(access_token),
                password=access_token,
                sslmode="require",
                connect_timeout=60,
                application_name=application_name,
                autocommit=autocommit,
            )
        except psycopg.OperationalError as exc:
            last_error = exc
            message = str(exc).lower()
            if any(word in message for word in ("authentication", "password", "role", "denied")):
                raise
            # A paused database takes a moment to resume.
            time.sleep(15 * (attempt + 1))
    raise last_error


def query(conn: psycopg.Connection, sql: str, params=None):
    """Run a query and return a pandas DataFrame."""
    import pandas as pd

    with conn.cursor() as cur:
        cur.execute(sql, params)
        columns = [c.name for c in cur.description]
        return pd.DataFrame(cur.fetchall(), columns=columns)


def explain(conn: psycopg.Connection, sql: str, params=None, analyze: bool = False, width: int = 140) -> str:
    """EXPLAIN output as text. Parameters are bound on the client so EXPLAIN accepts them."""
    options = "ANALYZE, COSTS OFF, TIMING OFF, SUMMARY ON" if analyze else "COSTS OFF"
    with psycopg.ClientCursor(conn) as cur:
        cur.execute(f"EXPLAIN ({options}) {sql}", params)
        lines = [row[0] for row in cur.fetchall()]
    return "\n".join(line if len(line) <= width else line[:width] + "..." for line in lines)


def execution_ms(conn: psycopg.Connection, sql: str, params=None) -> float:
    """Server-side execution time in milliseconds, from EXPLAIN ANALYZE."""
    for line in explain(conn, sql, params, analyze=True, width=100_000).splitlines():
        if line.strip().startswith("Execution Time:"):
            return float(line.split(":")[1].split()[0])
    return float("nan")


def extension_version(conn: psycopg.Connection, name: str) -> str | None:
    row = conn.execute("SELECT extversion FROM pg_extension WHERE extname = %s", (name,)).fetchone()
    return row[0] if row else None
