"""DDL for the horizon_sample schema, one entry per object.

The layout (manifest.json, main.sql, tables/, views/) follows the Fabric pgschema item
definition, so the same files can be sent to the Fabric REST API. During the preview that call
was rejected (PgSchemaRequestRejected), so scripts/load_data.py applies the files over PostgreSQL.
"""
from __future__ import annotations

import json

SCHEMA_FILES = {
    "manifest.json": json.dumps({
        "$schema": "https://developer.microsoft.com/json-schemas/fabric/item/postgreSQLDatabase/definition/manifest/1.0.0/schema.json",
        "format": "pgschema",
        "version": "1.0.0",
    }),
    "main.sql": "\n".join([
        "CREATE SCHEMA IF NOT EXISTS horizon_sample;",
        r"\i tables/customers.sql",
        r"\i tables/products.sql",
        r"\i tables/orders.sql",
        r"\i tables/order_lines.sql",
        r"\i views/customer_revenue.sql",
        r"\i views/product_sales.sql",
        "",
    ]),
    "tables/customers.sql": """CREATE TABLE horizon_sample.customers (
    customer_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_name text NOT NULL UNIQUE,
    segment text NOT NULL CHECK (segment IN ('Enterprise', 'Commercial', 'SMB')),
    country text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
""",
    "tables/products.sql": """CREATE TABLE horizon_sample.products (
    product_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku text NOT NULL UNIQUE,
    product_name text NOT NULL,
    category text NOT NULL,
    unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
    created_at timestamptz NOT NULL DEFAULT now()
);
""",
    "tables/orders.sql": """CREATE TABLE horizon_sample.orders (
    order_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_reference text NOT NULL UNIQUE,
    customer_id bigint NOT NULL REFERENCES horizon_sample.customers (customer_id),
    order_date date NOT NULL DEFAULT current_date,
    status text NOT NULL CHECK (status IN ('open', 'processing', 'completed', 'cancelled')),
    total numeric(12, 2) NOT NULL CHECK (total >= 0),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_orders_customer_date ON horizon_sample.orders (customer_id, order_date DESC);
""",
    "tables/order_lines.sql": """CREATE TABLE horizon_sample.order_lines (
    order_id bigint NOT NULL REFERENCES horizon_sample.orders (order_id) ON DELETE CASCADE,
    line_number integer NOT NULL CHECK (line_number > 0),
    product_id bigint NOT NULL REFERENCES horizon_sample.products (product_id),
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_price numeric(10, 2) NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (order_id, line_number)
);

CREATE INDEX ix_order_lines_product ON horizon_sample.order_lines (product_id);
""",
    "views/customer_revenue.sql": """CREATE VIEW horizon_sample.customer_revenue AS
SELECT
    c.customer_id,
    c.customer_name,
    c.segment,
    c.country,
    count(o.order_id) AS order_count,
    coalesce(sum(o.total), 0) AS total_revenue
FROM horizon_sample.customers AS c
LEFT JOIN horizon_sample.orders AS o
  ON o.customer_id = c.customer_id
 AND o.status <> 'cancelled'
GROUP BY c.customer_id, c.customer_name, c.segment, c.country;
""",
    "views/product_sales.sql": """CREATE VIEW horizon_sample.product_sales AS
SELECT
    p.product_id,
    p.sku,
    p.product_name,
    p.category,
    coalesce(sum(s.quantity), 0) AS units_sold,
    coalesce(sum(s.quantity * s.unit_price), 0) AS revenue
FROM horizon_sample.products AS p
LEFT JOIN (
    SELECT l.product_id, l.quantity, l.unit_price
    FROM horizon_sample.order_lines AS l
    JOIN horizon_sample.orders AS o ON o.order_id = l.order_id
    WHERE o.status <> 'cancelled'
) AS s ON s.product_id = p.product_id
GROUP BY p.product_id, p.sku, p.product_name, p.category;
""",
}

DDL_ORDER = [
    "tables/customers.sql",
    "tables/products.sql",
    "tables/orders.sql",
    "tables/order_lines.sql",
    "views/customer_revenue.sql",
    "views/product_sales.sql",
]

# Added by notebooks/01_add_data.ipynb: product descriptions and support tickets give the
# search and AI notebooks some real text to work with.
ENRICHMENT_DDL = """
ALTER TABLE horizon_sample.products ADD COLUMN IF NOT EXISTS description text;

CREATE TABLE IF NOT EXISTS horizon_sample.support_tickets (
    ticket_id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_reference text NOT NULL UNIQUE,
    customer_id bigint NOT NULL REFERENCES horizon_sample.customers (customer_id),
    order_id bigint REFERENCES horizon_sample.orders (order_id) ON DELETE SET NULL,
    product_id bigint REFERENCES horizon_sample.products (product_id),
    channel text NOT NULL CHECK (channel IN ('email', 'chat', 'phone', 'web')),
    category text NOT NULL,
    subject text NOT NULL,
    body text NOT NULL,
    status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending', 'resolved')),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ix_support_tickets_customer
    ON horizon_sample.support_tickets (customer_id, created_at DESC);
"""


def idempotent(ddl: str) -> str:
    """Make a DDL file safe to run twice."""
    return (ddl.replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS ")
               .replace("CREATE INDEX ", "CREATE INDEX IF NOT EXISTS ")
               .replace("CREATE VIEW ", "CREATE OR REPLACE VIEW "))
