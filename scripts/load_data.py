"""Apply the horizon_sample schema and load the synthetic data into Fabric HorizonDB.

Connects as the database creator with a Microsoft Entra token: no password and no key.
Safe to run again: the DDL uses IF NOT EXISTS / OR REPLACE and the data is upserted on
business keys (customer name, SKU, order reference).

    python scripts/load_data.py
"""
from __future__ import annotations

import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from horizondb_retail import data, db  # noqa: E402

SEED = 2026


def main() -> None:
    orders = data.build_orders(random.Random(SEED))
    with db.connect(application_name="horizondb-retail-loader") as conn:
        data.apply_core_schema(conn)
        print("Schema applied")

        with conn.transaction(), conn.cursor() as cur:
            data.upsert_customers(cur, data.CUSTOMERS)
            data.upsert_products(cur)
            data.upsert_orders(cur, orders)
        print("Data loaded")

        server_version = conn.execute("SELECT current_setting('server_version')").fetchone()[0]
        mismatches = conn.execute("""
            SELECT count(*) FROM horizon_sample.orders o
            WHERE o.total <> (SELECT sum(l.quantity * l.unit_price)
                              FROM horizon_sample.order_lines l WHERE l.order_id = o.order_id)
        """).fetchone()[0]
        top_customers = conn.execute("""
            SELECT customer_name, segment, order_count, total_revenue
            FROM horizon_sample.customer_revenue ORDER BY total_revenue DESC LIMIT 5
        """).fetchall()
        by_category = conn.execute("""
            SELECT category, sum(units_sold), sum(revenue)
            FROM horizon_sample.product_sales GROUP BY category ORDER BY 3 DESC
        """).fetchall()
        counts = data.row_counts(conn)

    print(json.dumps({
        "server_version": server_version,
        "rows": counts,
        "orders_with_total_mismatch": mismatches,
        "top_customers": [[c, s, n, float(r)] for c, s, n, r in top_customers],
        "revenue_by_category": [[c, int(u), float(r)] for c, u, r in by_category],
    }, indent=2))


if __name__ == "__main__":
    main()
