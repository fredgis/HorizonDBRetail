"""Synthetic retail data: customers, products, orders and support tickets.

Company names are the fictitious brands Microsoft uses in its samples. No real person or
company data is involved.
"""
from __future__ import annotations

import random
from datetime import date, datetime, time, timedelta, timezone

from .schema import DDL_ORDER, ENRICHMENT_DDL, SCHEMA_FILES, idempotent

CUSTOMERS = [
    ("Contoso Retail", "Enterprise", "United States"),
    ("Fabrikam Stores", "Commercial", "United States"),
    ("Adventure Works", "Enterprise", "United States"),
    ("Northwind Traders", "Commercial", "Canada"),
    ("Tailspin Toys", "SMB", "United Kingdom"),
    ("Wide World Importers", "Enterprise", "Germany"),
    ("Litware Inc.", "Commercial", "France"),
    ("Proseware", "SMB", "France"),
    ("Woodgrove Bank", "Enterprise", "Switzerland"),
    ("Alpine Ski House", "SMB", "Switzerland"),
    ("Coho Winery", "SMB", "France"),
    ("Fourth Coffee", "Commercial", "Italy"),
    ("Margie's Travel", "SMB", "Spain"),
    ("Trey Research", "Commercial", "Netherlands"),
    ("Lamna Healthcare", "Enterprise", "Belgium"),
    ("Relecloud", "Commercial", "Ireland"),
    ("VanArsdel Ltd.", "Enterprise", "Sweden"),
    ("A. Datum Corporation", "Enterprise", "United States"),
    ("Wingtip Toys", "SMB", "Canada"),
    ("Southridge Video", "Commercial", "Australia"),
]

# Extra customers that notebooks/01_add_data.ipynb can add, a few at a time.
EXTRA_CUSTOMERS = [
    ("Blue Yonder Airlines", "Enterprise", "United States"),
    ("City Power & Light", "Enterprise", "Canada"),
    ("Consolidated Messenger", "Commercial", "United Kingdom"),
    ("Graphic Design Institute", "SMB", "Germany"),
    ("Humongous Insurance", "Enterprise", "France"),
    ("Lucerne Publishing", "Commercial", "Switzerland"),
    ("Nod Publishers", "SMB", "Ireland"),
    ("School of Fine Art", "SMB", "Italy"),
    ("The Phone Company", "Commercial", "Spain"),
    ("First Up Consultants", "SMB", "Netherlands"),
    ("Bellows College", "Commercial", "Belgium"),
    ("Best For You Organics", "SMB", "Sweden"),
]

PRODUCTS = [
    ("BK-R50R-52", "Road-550 Bike 52", "Bikes", 1120.00),
    ("BK-M68B-42", "Mountain-200 Black 42", "Bikes", 2294.99),
    ("BK-T79Y-50", "Touring-1000 Yellow 50", "Bikes", 2384.07),
    ("BK-E20E-M", "E-Bike City M", "Bikes", 2890.00),
    ("CM-HL-FRM", "HL Road Frame", "Components", 1431.50),
    ("CM-WH-ML", "ML Mountain Wheel", "Components", 209.03),
    ("CM-CH-HL", "HL Chain", "Components", 20.24),
    ("CM-BR-RD", "Rear Brakes", "Components", 106.50),
    ("CL-JR-L", "Long-Sleeve Jersey L", "Clothing", 49.99),
    ("CL-SH-M", "Cycling Shorts M", "Clothing", 69.99),
    ("CL-GL-M", "Full-Finger Gloves M", "Clothing", 37.99),
    ("CL-CAP-U", "Cycling Cap", "Clothing", 8.99),
    ("AC-HLM-B", "Sport-100 Helmet Black", "Accessories", 34.99),
    ("AC-BTL-1", "Water Bottle 750 ml", "Accessories", 4.99),
    ("AC-LCK-C", "Cable Lock", "Accessories", 25.00),
    ("AC-PMP-M", "Mini Pump", "Accessories", 19.99),
]

DESCRIPTIONS = {
    "BK-R50R-52": "Aluminium road bike with a 52 cm frame and 18 speeds. Light enough for long weekend rides on paved roads.",
    "BK-M68B-42": "Full-suspension mountain bike with hydraulic disc brakes, made for rocky trails and steep descents.",
    "BK-T79Y-50": "Steel touring bike with rack mounts and a relaxed riding position, built to carry luggage on multi-day trips.",
    "BK-E20E-M": "Electric city bike with a 500 Wh battery, a step-through frame and built-in lights. About 80 km of range for daily commuting.",
    "CM-HL-FRM": "High-end carbon road frame weighing 950 g, for riders who build their own race bike.",
    "CM-WH-ML": "29-inch mountain bike wheel with a tubeless-ready rim and sealed bearings.",
    "CM-CH-HL": "11-speed chain with nickel-plated links for smooth, quiet shifting.",
    "CM-BR-RD": "Hydraulic rear disc brake with a 160 mm rotor and adjustable lever reach.",
    "CL-JR-L": "Breathable long-sleeve cycling jersey with three back pockets and reflective details.",
    "CL-SH-M": "Padded cycling shorts with a chamois insert for long rides.",
    "CL-GL-M": "Full-finger gloves with gel padding and fingertips that work on touch screens.",
    "CL-CAP-U": "Cotton cycling cap that fits under a helmet and keeps the sun out of your eyes.",
    "AC-HLM-B": "Lightweight road helmet with 18 vents and an adjustable fit system.",
    "AC-BTL-1": "BPA-free 750 ml bottle with a leak-proof cap. Fits standard bottle cages.",
    "AC-LCK-C": "1.8 m braided steel cable lock with a key, for short stops in town.",
    "AC-PMP-M": "Compact hand pump with a pressure gauge. Works with Presta and Schrader valves.",
}

MAX_QUANTITY = {"Bikes": 2, "Components": 4, "Clothing": 5, "Accessories": 6}
ORDER_COUNT = 300


def build_orders(rng: random.Random, count: int = ORDER_COUNT, first_number: int = 10001,
                 customers=CUSTOMERS, days: int = 365, today: date | None = None) -> list[dict]:
    """Orders with one to four lines. customers holds (name, segment, ...) tuples."""
    today = today or date.today()
    orders = []
    for n in range(count):
        customer = rng.choice(customers)
        offset = rng.randint(0, days - 1)
        if offset < 5:
            status = rng.choice(["open", "processing"])
        else:
            status = rng.choices(["completed", "processing", "open", "cancelled"], weights=[72, 8, 12, 8])[0]
        discount = 0.95 if customer[1] == "Enterprise" else 1.0
        lines = []
        for line_number, product in enumerate(rng.sample(PRODUCTS, rng.randint(1, 4)), start=1):
            quantity = rng.randint(1, MAX_QUANTITY[product[2]])
            lines.append((line_number, product[0], quantity, round(product[3] * discount, 2)))
        total = round(sum(q * p for _, _, q, p in lines), 2)
        orders.append({
            "reference": f"ORD-{first_number + n}",
            "customer": customer[0],
            "order_date": today - timedelta(days=offset),
            "status": status,
            "total": total,
            "lines": lines,
        })
    return orders


# category, subject, body, urgency (probability of an urgent ending), product categories or None
TICKET_TEMPLATES = [
    ("payment", "Payment failed at checkout", "We tried to pay for order {order} three times and the card payment fails with error 500 every time.", 0.7, None),
    ("payment", "Payment integration still failing", "The payment integration still fails on our side. Orders from our web shop cannot be paid since this morning.", 0.8, None),
    ("payment", "Charged twice for {order}", "Our bank statement shows two charges for order {order}. Please refund one of them.", 0.4, None),
    ("delivery", "Order {order} has not arrived", "Order {order} was due last week and the tracking page has not moved for five days.", 0.5, None),
    ("delivery", "Delivered to the wrong address", "Tracking says order {order} was delivered, but nobody here received it. The address on the label looks wrong.", 0.5, None),
    ("damaged", "{product} arrived damaged", "The box was crushed and the {product} inside is bent. We cannot sell it like this.", 0.5, None),
    ("damaged", "Scratches on the {product}", "The {product} from order {order} has deep scratches on the frame.", 0.3, ["Bikes", "Components"]),
    ("return", "Return request for {product}", "We ordered too many {product} units with order {order}. How do we send the extra ones back?", 0.1, None),
    ("refund", "Refund not received", "We returned the {product} three weeks ago and the refund has still not reached our account.", 0.4, None),
    ("product_question", "Is the {product} good for commuting?", "A customer wants to ride to work in the city every day. Is the {product} a good choice for that?", 0.05, ["Bikes"]),
    ("product_question", "Size advice for the {product}", "Which size of {product} would you recommend for a rider who is 1.80 m tall?", 0.05, ["Bikes", "Clothing"]),
    ("product_question", "Does the {product} fit?", "Does the {product} fit a 2021 road bike with an 11-speed groupset?", 0.05, ["Components"]),
    ("warranty", "Warranty claim for {product}", "The {product} stopped working after six weeks of normal use. We would like a replacement under warranty.", 0.4, ["Bikes", "Components"]),
    ("invoice", "Copy of the invoice for {order}", "Could you send a copy of the invoice for order {order}? Our accounting team needs it to close the month.", 0.2, None),
    ("account", "Update our billing address", "We moved offices. Please update the billing address on our account before the next order.", 0.1, None),
    ("feedback", "Thanks for the quick delivery", "Just a note to say thanks. The {product} arrived early and our customers love it.", 0.0, None),
]
URGENT_ENDINGS = [
    "This blocks our sales team, please help today.",
    "We need an answer before noon.",
    "Our store reopens on Monday and we cannot wait any longer.",
    "Please call me back as soon as possible.",
]
CALM_ENDINGS = ["No rush, whenever you have time.", "Thanks in advance.", "Let me know when you can.", ""]


def build_tickets(rng: random.Random, orders: list[tuple], products: list[tuple], lines: dict,
                  count: int, first_number: int = 1, now: datetime | None = None) -> list[dict]:
    """Support tickets tied to real orders.

    orders: (order_id, order_reference, customer_id, order_date) tuples
    products: (product_id, product_name, category) tuples
    lines: order_id -> list of product_id
    """
    now = now or datetime.now(timezone.utc)
    by_id = {p[0]: p for p in products}
    tickets = []
    for n in range(count):
        category, subject, body, urgency, allowed = rng.choice(TICKET_TEMPLATES)
        order_id, reference, customer_id, order_date = rng.choice(orders)
        candidates = [by_id[pid] for pid in lines.get(order_id, []) if pid in by_id]
        if allowed:
            candidates = [p for p in candidates if p[2] in allowed] or [p for p in products if p[2] in allowed]
        product = rng.choice(candidates or products)
        ending = rng.choice(URGENT_ENDINGS) if rng.random() < urgency else rng.choice(CALM_ENDINGS)
        text = body.format(order=reference, product=product[1])
        created = datetime.combine(order_date, time(9), tzinfo=timezone.utc) + timedelta(
            days=rng.randint(1, 20), minutes=rng.randint(0, 600))
        created = min(created, now - timedelta(minutes=rng.randint(5, 600)))
        age_days = (now - created).days
        status = rng.choices(["resolved", "pending", "open"], weights=[80, 12, 8] if age_days > 14 else [20, 30, 50])[0]
        tickets.append({
            "reference": f"TCK-{first_number + n:05d}",
            "customer_id": customer_id,
            "order_id": order_id if "{order}" in subject + body else None,
            "product_id": product[0] if "{product}" in subject + body or category in ("damaged", "warranty") else None,
            "channel": rng.choice(["email", "email", "web", "chat", "phone"]),
            "category": category,
            "subject": subject.format(order=reference, product=product[1]),
            "body": f"{text} {ending}".strip(),
            "status": status,
            "created_at": created,
        })
    return tickets


# Loaders --------------------------------------------------------------------------------------

def apply_core_schema(conn) -> None:
    with conn.transaction():
        conn.execute("CREATE SCHEMA IF NOT EXISTS horizon_sample")
        for path in DDL_ORDER:
            conn.execute(idempotent(SCHEMA_FILES[path]))


def apply_enrichment_schema(conn) -> None:
    with conn.transaction():
        conn.execute(ENRICHMENT_DDL)


def upsert_customers(cur, customers) -> None:
    cur.executemany(
        """INSERT INTO horizon_sample.customers (customer_name, segment, country)
           VALUES (%s, %s, %s)
           ON CONFLICT (customer_name) DO UPDATE
           SET segment = EXCLUDED.segment, country = EXCLUDED.country""",
        customers,
    )


def upsert_products(cur, products=PRODUCTS) -> None:
    cur.executemany(
        """INSERT INTO horizon_sample.products (sku, product_name, category, unit_price)
           VALUES (%s, %s, %s, %s)
           ON CONFLICT (sku) DO UPDATE
           SET product_name = EXCLUDED.product_name, category = EXCLUDED.category,
               unit_price = EXCLUDED.unit_price""",
        products,
    )


def upsert_descriptions(cur) -> None:
    cur.executemany(
        "UPDATE horizon_sample.products SET description = %s WHERE sku = %s",
        [(text, sku) for sku, text in DESCRIPTIONS.items()],
    )


def upsert_orders(cur, orders: list[dict]) -> int:
    """Insert or update orders by reference, then replace their lines. Returns the line count."""
    customer_ids = dict(cur.execute("SELECT customer_name, customer_id FROM horizon_sample.customers").fetchall())
    product_ids = dict(cur.execute("SELECT sku, product_id FROM horizon_sample.products").fetchall())
    cur.executemany(
        """INSERT INTO horizon_sample.orders (order_reference, customer_id, order_date, status, total)
           VALUES (%s, %s, %s, %s, %s)
           ON CONFLICT (order_reference) DO UPDATE
           SET customer_id = EXCLUDED.customer_id, order_date = EXCLUDED.order_date,
               status = EXCLUDED.status, total = EXCLUDED.total""",
        [(o["reference"], customer_ids[o["customer"]], o["order_date"], o["status"], o["total"]) for o in orders],
    )
    order_ids = dict(cur.execute(
        "SELECT order_reference, order_id FROM horizon_sample.orders WHERE order_reference = ANY(%s)",
        ([o["reference"] for o in orders],),
    ).fetchall())
    cur.execute("DELETE FROM horizon_sample.order_lines WHERE order_id = ANY(%s)", (list(order_ids.values()),))
    rows = [(order_ids[o["reference"]], ln, product_ids[sku], qty, price)
            for o in orders for ln, sku, qty, price in o["lines"]]
    cur.executemany(
        """INSERT INTO horizon_sample.order_lines (order_id, line_number, product_id, quantity, unit_price)
           VALUES (%s, %s, %s, %s, %s)""",
        rows,
    )
    return len(rows)


def insert_tickets(cur, tickets: list[dict]) -> None:
    cur.executemany(
        """INSERT INTO horizon_sample.support_tickets
               (ticket_reference, customer_id, order_id, product_id, channel, category, subject, body, status, created_at)
           VALUES (%(reference)s, %(customer_id)s, %(order_id)s, %(product_id)s, %(channel)s, %(category)s,
                   %(subject)s, %(body)s, %(status)s, %(created_at)s)
           ON CONFLICT (ticket_reference) DO NOTHING""",
        tickets,
    )


def next_number(cur, table: str, column: str, prefix: str, default: int) -> int:
    """Next free number for references such as ORD-10301 or TCK-00042."""
    row = cur.execute(
        f"SELECT max(substring({column} FROM %s)::int) FROM horizon_sample.{table} WHERE {column} LIKE %s",
        (f"^{prefix}(\\d+)$", f"{prefix}%"),
    ).fetchone()
    return (row[0] + 1) if row and row[0] else default


def row_counts(conn) -> dict:
    tables = ["customers", "products", "orders", "order_lines"]
    exists = conn.execute("SELECT to_regclass('horizon_sample.support_tickets') IS NOT NULL").fetchone()[0]
    if exists:
        tables.append("support_tickets")
    return {t: conn.execute(f"SELECT count(*) FROM horizon_sample.{t}").fetchone()[0] for t in tables}
