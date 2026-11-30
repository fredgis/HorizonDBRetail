"""Draw the two README diagrams: assets/architecture.svg and assets/data-model.svg.

No dependencies. Move a box or reword a label below, then run

    python assets/diagrams.py

Both SVGs switch between light and dark with the reader's theme.
"""

from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parent

SANS = "'Segoe UI', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif"
MONO = "ui-monospace, 'Cascadia Mono', 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', monospace"

# (light, dark). Navy and amber are the banner and deck colors; red marks the one path we could not use.
COLORS = {
    "bg": ("#FFFFFF", "#1F2A44"),
    "frame": ("#E3E7EE", "#2E3B5A"),
    "ink": ("#1F2A44", "#FFFFFF"),
    "muted": ("#5B6578", "#C9D1DE"),
    "edge": ("#6B7488", "#9AA6BC"),
    "warn": ("#B42318", "#FF8A80"),
    "amber": ("#9A6212", "#E3A33B"),
    "amber-line": ("#C98A2E", "#E3A33B"),
    "db-fill": ("#1F2A44", "#F2F4F8"),
    "db-ink": ("#FFFFFF", "#1F2A44"),
    "db-muted": ("#C9D1DE", "#4A5468"),
    "fabric-fill": ("#FDF4E3", "#46403A"),
    "plain-fill": ("#FFFFFF", "#26324D"),
    "plain-line": ("#9AA4B5", "#8E9AB0"),
    "head": ("#1F2A44", "#3A4A6E"),
    "table-line": ("#1F2A44", "#8E9AB0"),
    "body": ("#FFFFFF", "#26324D"),
    "side-head": ("#EEF1F5", "#2B3448"),
    "side-ink": ("#1F2A44", "#E8ECF4"),
    "side-line": ("#9AA4B5", "#5F6B82"),
}


def style():
    light = " ".join(f"--{k}: {v[0]};" for k, v in COLORS.items())
    dark = " ".join(f"--{k}: {v[1]};" for k, v in COLORS.items())
    return f"""
svg {{ {light} }}
@media (prefers-color-scheme: dark) {{ svg {{ {dark} }} }}
text {{ font-family: {SANS}; fill: var(--ink); }}
.mono {{ font-family: {MONO}; }}
.card {{ fill: var(--bg); stroke: var(--frame); }}
.title {{ font-size: 16px; font-weight: 600; }}
.sub {{ font-size: 13px; fill: var(--muted); }}
.label {{ font-size: 13px; }}
.warn-text {{ fill: var(--warn); }}
.region {{ fill: none; stroke: var(--amber-line); stroke-width: 1.4; stroke-dasharray: 7 6; }}
.region-label {{ font-size: 13px; font-weight: 600; fill: var(--amber); }}
.box {{ stroke-width: 1.5; }}
.db .box {{ fill: var(--db-fill); stroke: var(--db-fill); }}
.db .title {{ fill: var(--db-ink); }}
.db .sub {{ fill: var(--db-muted); }}
.fabric .box {{ fill: var(--fabric-fill); stroke: var(--amber-line); }}
.plain .box {{ fill: var(--plain-fill); stroke: var(--plain-line); }}
.line {{ fill: none; stroke: var(--edge); stroke-width: 1.6; }}
.dashed {{ stroke-dasharray: 6 5; }}
.line.warn {{ stroke: var(--warn); }}
.tip {{ fill: var(--edge); }}
.tip.warn {{ fill: var(--warn); }}
.table-body {{ fill: var(--body); }}
.table-head {{ fill: var(--head); }}
.table-line {{ fill: none; stroke: var(--table-line); stroke-width: 1.5; }}
.table-name {{ font-size: 14px; font-weight: 700; fill: #FFFFFF; }}
.side .table-head {{ fill: var(--side-head); }}
.side .table-line {{ stroke: var(--side-line); }}
.side .table-name {{ fill: var(--side-ink); }}
.col {{ font-size: 13px; }}
.key {{ font-size: 12px; fill: var(--muted); }}
.vector {{ fill: var(--amber); }}
.legend {{ font-size: 13px; fill: var(--muted); }}
.glyph {{ fill: var(--side-head); stroke: var(--side-line); stroke-width: 1.2; }}
"""


def num(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def path_d(points, radius=8):
    """Orthogonal polyline with rounded corners."""
    d = [f"M{num(points[0][0])},{num(points[0][1])}"]
    for i in range(1, len(points) - 1):
        (x0, y0), (x1, y1), (x2, y2) = points[i - 1], points[i], points[i + 1]
        r = min(radius, abs(x1 - x0 + y1 - y0) / 2, abs(x2 - x1 + y2 - y1) / 2)
        ax = x1 - r * ((x1 > x0) - (x1 < x0))
        ay = y1 - r * ((y1 > y0) - (y1 < y0))
        bx = x1 + r * ((x2 > x1) - (x2 < x1))
        by = y1 + r * ((y2 > y1) - (y2 < y1))
        d.append(f"L{num(ax)},{num(ay)} Q{num(x1)},{num(y1)} {num(bx)},{num(by)}")
    d.append(f"L{num(points[-1][0])},{num(points[-1][1])}")
    return " ".join(d)


def spans(parts):
    """parts: list of (text, is_code). Code is set in the monospace font."""
    return "".join(
        f'<tspan class="mono">{escape(t)}</tspan>' if code else f"<tspan>{escape(t)}</tspan>"
        for t, code in parts
    )


def line(points, kind=""):
    tip = "tip-warn" if "warn" in kind else "tip"
    return f'<path class="line {kind}" d="{path_d(points)}" marker-end="url(#{tip})"/>'


def label(x, y, parts, anchor="middle", warn=False):
    cls = "label warn-text" if warn else "label"
    return f'<text class="{cls}" x="{num(x)}" y="{num(y)}" text-anchor="{anchor}">{spans(parts)}</text>'


def document(width, height, title, desc, body):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">
<title id="title">{escape(title)}</title>
<desc id="desc">{escape(desc)}</desc>
<style>{style()}</style>
<defs>
  <marker id="tip" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto"><path class="tip" d="M0,1 L10,5 L0,9 z"/></marker>
  <marker id="tip-warn" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto"><path class="tip warn" d="M0,1 L10,5 L0,9 z"/></marker>
</defs>
<rect class="card" x="0.5" y="0.5" width="{width - 1}" height="{height - 1}" rx="12"/>
{body}
</svg>
"""


# ---------------------------------------------------------------- architecture

def node(kind, x, y, w, h, titles, subs=(), code_subs=False):
    rows = [(t, "title", 20, 16) for t in titles] + [(s, "sub mono" if code_subs else "sub", 18, 13) for s in subs]
    top = y + (h - sum(r[2] for r in rows)) / 2
    out = [f'<g class="{kind}">', f'<rect class="box" x="{x}" y="{y}" width="{w}" height="{h}" rx="10"/>']
    for text, cls, step, size in rows:
        baseline = top + step / 2 + size * 0.35
        out.append(f'<text class="{cls}" x="{num(x + w / 2)}" y="{num(baseline)}" text-anchor="middle">{escape(text)}</text>')
        top += step
    out.append("</g>")
    return "\n".join(out)


def architecture():
    body = [
        '<rect class="region" x="16" y="134" width="878" height="290" rx="14"/>',
        '<text class="region-label" x="882" y="154" text-anchor="end">Fabric workspace, folder HorizonDemo</text>',
        # Lines first so the boxes sit on top of them.
        line([(250, 215), (370, 215)]),
        line([(145, 180), (145, 62), (400, 62)]),
        line([(475, 180), (475, 104)], "dashed warn"),
        line([(580, 215), (680, 215)], "dashed"),
        line([(775, 250), (775, 330)]),
        line([(475, 250), (475, 365), (680, 365)]),
        line([(145, 330), (145, 250)], "dashed"),
        node("plain", 400, 20, 300, 84, ["Microsoft Foundry"], ["gpt-6-luna, text-embedding-3-large", "Decision-1.1"], code_subs=True),
        node("plain", 40, 180, 210, 70, ["12 notebooks"], ["in Fabric or in Jupyter"]),
        node("db", 370, 180, 210, 70, ["Fabric HorizonDB"], ["PostgreSQL 17"]),
        node("fabric", 680, 180, 190, 70, ["OneLake mirror"], ["Delta tables"]),
        node("fabric", 40, 330, 210, 70, ["HorizonRetailLake"], ["lakehouse"]),
        node("fabric", 680, 330, 190, 70, ["SQL analytics", "endpoint"]),
        label(310, 207, [("Fabric token", False)]),
        label(272, 54, [("Cognitive Services token", False)]),
        label(465, 160, [("azure_ai", True), (" needs an API key", False)], anchor="end", warn=True),
        label(630, 207, [("azure_cdc", True)]),
        label(577, 357, [("pg_fabric_fdw", True)]),
        label(155, 294, [("package + .env", False)], anchor="start"),
    ]
    return document(
        910, 440, "How HorizonDBRetail fits together",
        "Notebooks, in Fabric or in Jupyter, sign in to Fabric HorizonDB with a Fabric token and to Microsoft Foundry "
        "with a Cognitive Services token. In Fabric they load the helper package and .env from the HorizonRetailLake "
        "lakehouse. azure_cdc mirrors the database to OneLake, the SQL analytics endpoint reads the mirror, and "
        "pg_fabric_fdw queries that endpoint from PostgreSQL. A red dashed line from the database to Foundry marks "
        "azure_ai, which needs an API key.",
        "\n".join(body),
    )


# ------------------------------------------------------------------ data model

HEAD, ROW, PAD = 34, 22, 10


def table(kind, name, x, y, rows, w=232):
    h = HEAD + ROW * len(rows) + PAD
    out = [
        f'<g class="{kind}">',
        f'<rect class="table-body" x="{x}" y="{y}" width="{w}" height="{h}" rx="8"/>',
        f'<path class="table-head" d="M{x},{y + 8} Q{x},{y} {x + 8},{y} H{x + w - 8} Q{x + w},{y} {x + w},{y + 8} V{y + HEAD} H{x} Z"/>',
        f'<rect class="table-line" x="{x}" y="{y}" width="{w}" height="{h}" rx="8"/>',
        f'<text class="table-name mono" x="{x + 14}" y="{y + 22}">{escape(name)}</text>',
    ]
    for i, (column, key) in enumerate(rows):
        baseline = y + HEAD + ROW * i + ROW / 2 + 4.5
        key_cls = "key mono vector" if key.startswith("vector") else "key mono"
        out.append(f'<text class="col mono" x="{x + 14}" y="{num(baseline)}">{escape(column)}</text>')
        out.append(f'<text class="{key_cls}" x="{x + w - 14}" y="{num(baseline)}" text-anchor="end">{escape(key)}</text>')
    out.append("</g>")
    return "\n".join(out)


def data_model():
    a, b, c = 32, 324, 616
    legend_x, text_x = 32, 80
    body = [
        # Arrows go from the foreign key to the parent table, as on the deck's physical model.
        line([(324, 99), (294, 99), (294, 77), (264, 77)]),
        line([(616, 77), (556, 77)]),
        line([(732, 142), (732, 200)]),
        line([(440, 200), (440, 120)], "dashed"),
        line([(556, 311), (586, 311), (586, 245), (616, 245)], "dashed"),
        line([(324, 267), (148, 267), (148, 120)]),
        line([(440, 380), (440, 332)]),
        line([(732, 380), (732, 288)]),
        table("core", "customers", a, 32, [("customer_id", "<pk>"), ("customer_name", "<ak>")]),
        table("core", "orders", b, 32, [("order_id", "<pk>"), ("customer_id", "<fk>")]),
        table("core", "order_lines", c, 32, [("order_id", "<pk,fk>"), ("line_number", "<pk>"), ("product_id", "<fk>")]),
        table("core", "support_tickets", b, 200, [("ticket_id", "<pk>"), ("customer_id", "<fk>"),
                                                  ("order_id", "<fk> nullable"), ("product_id", "<fk> nullable")]),
        table("core", "products", c, 200, [("product_id", "<pk>"), ("sku", "<ak>")]),
        table("side", "ticket_embeddings", b, 380, [("ticket_id", "<pk,fk>"), ("embedding", "vector(1536)")]),
        table("side", "product_embeddings", c, 380, [("product_id", "<pk,fk>"), ("embedding", "vector(1536)")]),
        # Legend, bottom left.
        line([(legend_x, 376), (legend_x + 36, 376)]),
        f'<text class="legend" x="{text_x}" y="380">foreign key to its parent</text>',
        line([(legend_x, 402), (legend_x + 36, 402)], "dashed"),
        f'<text class="legend" x="{text_x}" y="406">nullable foreign key</text>',
        f'<rect class="glyph" x="{legend_x}" y="421" width="36" height="14" rx="3"/>',
        f'<text class="legend" x="{text_x}" y="432">side table, from a notebook</text>',
        f'<text class="key mono vector" x="{legend_x}" y="458">vector</text>',
        f'<text class="legend" x="{text_x}" y="458">not mirrored to OneLake</text>',
    ]
    return document(
        880, 500, "HorizonDBRetail data model, keys only",
        "Schema horizon_sample. orders references customers. order_lines references orders and products. "
        "support_tickets references customers, and optionally orders and products. Two side tables written by "
        "notebooks, ticket_embeddings and product_embeddings, hold vector(1536) columns, which are not mirrored "
        "to OneLake.",
        "\n".join(body),
    )


if __name__ == "__main__":
    for name, svg in (("architecture.svg", architecture()), ("data-model.svg", data_model())):
        (OUT / name).write_text(svg, encoding="utf-8", newline="\n")
        print("wrote", OUT / name)
