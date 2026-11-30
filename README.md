# HorizonDBRetail

![Fabric HorizonDB](https://img.shields.io/badge/Fabric%20HorizonDB-public%20preview-1F2A44)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-336791)
![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB)
![License MIT](https://img.shields.io/badge/license-MIT-E3A33B)

Hands-on samples for **Fabric HorizonDB**, the serverless PostgreSQL database in Microsoft Fabric (public preview since Microsoft Ignite, November 2026).

A small bike retailer, HorizonRetail, gives every sample the same data: customers, products, orders and support tickets. On top of it you get:

* two scripts that create the database through the Fabric REST API and load the data,
* a notebook that adds more data whenever you want,
* **one notebook per installed extension**, each with a short scenario,
* a support-queue triage scenario with Microsoft **Decision-1.1**,
* a 41-slide deck that compares Fabric HorizonDB with Fabric SQL database, Azure HorizonDB, Azure Database for PostgreSQL (Flexible Server and elastic clusters) and Azure DocumentDB.

Everything authenticates with Microsoft Entra ID. The repository holds no key, no password and no tenant information.

## What is in the repository

| Path | Content |
| --- | --- |
| `scripts/provision.py` | Creates the `HorizonDemo` folder and the `HorizonRetail` database with the Fabric REST API |
| `scripts/load_data.py` | Applies the `horizon_sample` schema and loads 20 customers, 16 products and 300 orders |
| `notebooks/` | `01_add_data` plus one notebook per extension and the Decision scenario |
| `horizondb_retail/` | Small helper package: settings, Entra tokens, PostgreSQL connection, data generators, Foundry calls |
| `deck/` | `HorizonDB_Comparisons_Nov2026.pptx` and the `pptxgenjs` script that builds it |

## How the pieces fit

```mermaid
flowchart LR
    subgraph Local["Your machine"]
        S["scripts/<br/>provision.py, load_data.py"]
        N["notebooks/<br/>01 to 12"]
    end
    subgraph Fabric["Microsoft Fabric workspace"]
        DB[("Fabric HorizonDB<br/>PostgreSQL 17")]
        OL[("OneLake<br/>Delta tables")]
        EP["SQL analytics endpoint"]
    end
    subgraph Foundry["Microsoft Foundry"]
        M["gpt-6-luna<br/>text-embedding-3-large<br/>Decision-1.1"]
    end
    S -- "Fabric REST API" --> DB
    S -- "Entra token" --> DB
    N -- "Entra token" --> DB
    N -- "Entra token" --> M
    DB -- "azure_cdc mirroring" --> OL
    OL --> EP
    DB -- "pg_fabric_fdw" --> EP
```

## Data model

`scripts/load_data.py` creates the four core tables and two views. Notebook 01 adds product descriptions and the `support_tickets` table. The search and AI notebooks keep their results in side tables (`product_embeddings`, `ticket_embeddings`, `product_pitches`, `ticket_insights`, `ticket_triage`, `daily_revenue`), so the core tables stay free of `vector` columns, which OneLake mirroring does not copy.

```mermaid
erDiagram
    customers ||--o{ orders : places
    orders ||--|{ order_lines : contains
    products ||--o{ order_lines : "sold in"
    customers ||--o{ support_tickets : opens
    orders |o--o{ support_tickets : concerns
    products |o--o{ support_tickets : concerns
    customers {
        bigint customer_id PK
        text customer_name UK
        text segment
        text country
        timestamptz created_at
    }
    products {
        bigint product_id PK
        text sku UK
        text product_name
        text category
        numeric unit_price
        text description
        timestamptz created_at
    }
    orders {
        bigint order_id PK
        text order_reference UK
        bigint customer_id FK
        date order_date
        text status
        numeric total
        timestamptz created_at
    }
    order_lines {
        bigint order_id PK, FK
        integer line_number PK
        bigint product_id FK
        integer quantity
        numeric unit_price
    }
    support_tickets {
        bigint ticket_id PK
        text ticket_reference UK
        bigint customer_id FK
        bigint order_id FK
        bigint product_id FK
        text channel
        text category
        text subject
        text body
        text status
        timestamptz created_at
    }
```

Views: `customer_revenue` (orders and revenue per customer) and `product_sales` (units and revenue per product). Cancelled orders are left out of both. The company names are the fictitious brands Microsoft uses in its samples.

## Prerequisites

* A Fabric workspace on a capacity, with the tenant setting **PostgreSQL database (preview)** turned on.
* Python 3.12 and the Azure CLI.
* A Microsoft Foundry resource with three deployments: a chat model (`gpt-6-luna` here), `text-embedding-3-large` and `Decision-1.1`. Your account needs a data-plane role on it, such as *Cognitive Services OpenAI User*.
* Node.js 18 or later, only to rebuild the deck.

## Quick start

```bash
git clone <this-repository-url>
cd HorizonDBRetail
python -m venv .venv
.venv\Scripts\activate             # Windows
source .venv/bin/activate          # macOS, Linux
pip install -r requirements.txt

cp .env.example .env               # fill in your workspace, host and Foundry endpoint
az login --use-device-code --tenant <tenant-id>

python scripts/provision.py        # folder + database, prints the server host
python scripts/load_data.py        # schema + data, then a few checks
```

Then open the notebooks in VS Code or Jupyter and run `01_add_data` first. Only the database creator can connect to a Fabric HorizonDB database during the preview, so run everything with the account that ran `provision.py`.

## Notebooks

| # | Notebook | Extension | Scenario |
| --- | --- | --- | --- |
| 01 | `01_add_data` | | Product descriptions, new customers, recent orders and 400 support tickets. Run it again to add more. |
| 02 | `02_vector` | `vector` 0.8.7 | A shopper types "light bike for city commuting" and gets the e-bike, although no word matches. |
| 03 | `03_pg_diskann` | `pg_diskann` 0.7.3 | Similar support tickets through a DiskANN index, with recall and latency against an exact scan. |
| 04 | `04_pg_textsearch` | `pg_textsearch` 1.5.1 | BM25 keyword search on tickets, compared with `ILIKE`, then hybrid search with reciprocal rank fusion. |
| 05 | `05_azure_ai` | `azure_ai` 2.5.6 | Sales pitches, a yes/no filter and structured fields from tickets. Why the in-database calls need a key, and the keyless alternative. |
| 06 | `06_pg_durable` | `pg_durable` 0.2.7 | A daily revenue refresh as a durable workflow, a durable timer and a failing step. |
| 07 | `07_pg_fabric_fdw` | `pg_fabric_fdw` | Revenue by month and segment computed by Fabric from the mirror, joined with live data. |
| 08 | `08_azure_cdc` | `azure_cdc` 1.16 | Which tables are mirrored to OneLake, whether changes stream, and how long a new order takes to arrive. |
| 09 | `09_pg_qs` | `pg_qs` | Query Store: the heaviest statements of the last 7 days, interval by interval. |
| 10 | `10_pg_stat_statements` | `pg_stat_statements` 1.11 | Spot an N+1 query pattern from an ORM. |
| 11 | `11_pg_trgm` | `pg_trgm` 1.6 | Find "Contso Retial" and "watter bottle" despite the typos, with a GIN index. |
| 12 | `12_decision_triage` | Decision-1.1 | Probabilities of urgency, churn risk and refund request for each open ticket, then the queue sorted in SQL. |

Notebooks are committed without outputs. Each one starts with the same setup cell, which reads `.env` and connects with your Entra token.

## Authentication, in one table

| Call | Token audience | Notes |
| --- | --- | --- |
| Fabric REST API | `https://api.fabric.microsoft.com` | `provision.py`, and the endpoint metadata refresh in notebook 08 |
| PostgreSQL | `https://ossrdbms-aad.database.windows.net` | Default for every notebook. The token is the password, the user principal name is the role. |
| PostgreSQL, when `pg_fabric_fdw` reads Fabric | `https://analysis.windows.net/powerbi/api` | The wrapper reuses the session token. With the default audience the import fails. |
| Microsoft Foundry models | `https://ai.azure.com` | OpenAI client on `/openai/v1`, Decision-1.1 on `/providers/microsoft` |

### Why the AI notebooks call the models from Python

`azure_ai` can call models straight from SQL (`ai.embed`, `ai.generate`, `ai.is_true`, `ai.extract`). In Fabric HorizonDB, a model you register yourself with `model_registry.model_add` only accepts an **API key** (`p_auth_type => 'subscription-key'`). Managed identity is reserved for models the service provisions, and our database had none. Tenants that enforce keyless Foundry resources (`disableLocalAuth` set by policy) cannot use that path, so the notebooks call the models with an Entra token and store the results in PostgreSQL. Notebook 05 shows the refused registration and keeps the key-based SQL in comments.

## What we observed in the preview

Checked on 29 and 30 November 2026 on an F16 capacity in Central US. Preview behavior changes, so treat these as dated notes.

| Area | Observation |
| --- | --- |
| Provisioning | Creating the database together with its `pgschema` definition was rejected (`PgSchemaRequestRejected`). Creating it empty, then running the DDL, works. |
| Access | Only the creator can connect. Sharing the Fabric item does not grant PostgreSQL access. |
| Vector search | Semantic search on 16 products ranked the right product first for every test question. DiskANN on 400 tickets: mean recall@10 of 0.99, about 0.8 ms against 1.8 ms for the exact scan (server time). |
| BM25 | With bound parameters, wrap the text in `to_bm25query(text, index)`. Otherwise the planner reports that it found no BM25 index. |
| pg_durable | Workflows, durable timers and error reporting work, although the Fabric docs do not cover the extension yet. |
| Fabric data | `pg_fabric_fdw` pushes joins, filters and simple aggregates down to Fabric as T-SQL. Foreign tables are read-only. |
| Mirroring | Eligible tables report `OK`, but on our database changes stopped after the initial copy: no replication slot, a publication limited to the first four tables, and an endpoint whose last sync stayed at the first load. Check the mirroring status in the Fabric portal. |
| Query Store | Statement text is hidden (`[REDACTED: insufficient privilege]`). Join `query_id` with `pg_stat_statements.queryid` to read your own statements. |
| pg_stat_statements | `pg_stat_statements_reset()` is not allowed. The N+1 pattern showed 150 calls for 4.5 ms of server time, against 16.8 s on the client; the set-based query took 0.11 s. |
| Decision-1.1 | "The payment integration still fails. Please help today." scored 99.7 % for urgency. On 40 open tickets, payment tickets averaged 0.73 urgency and refund tickets 0.96 for "asks for money back". |

## The deck

`deck/HorizonDB_Comparisons_Nov2026.pptx` covers architecture, comparisons, scaling and sharding, this hands-on work (including the physical data model and the load scripts), one slide per extension and an extension matrix across services, with a link for every cell.

To rebuild it after an edit:

```bash
cd deck
npm install
npm run build
```

## Cleaning up

* Drop what the notebooks created: `DROP SCHEMA horizon_sample CASCADE;`, or only the side tables you no longer need.
* Delete the `HorizonRetail` item from the Fabric workspace to remove the database, its mirror and its SQL analytics endpoint.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). In short: no secrets or personal data in commits, and clear notebook outputs before you push.

## License and disclaimer

[MIT](LICENSE). This is a community sample, not an official Microsoft product. Fabric HorizonDB is in public preview: features, limits and behavior can change before general availability. All data is synthetic.
