<p align="center">
  <img src="assets/banner.svg" alt="HorizonDBRetail: PostgreSQL in Microsoft Fabric, one notebook per extension" width="100%">
</p>

<p align="center">
  <img alt="Fabric HorizonDB public preview" src="https://img.shields.io/badge/Fabric%20HorizonDB-public%20preview-1F2A44">
  <img alt="PostgreSQL 17" src="https://img.shields.io/badge/PostgreSQL-17-1F2A44">
  <img alt="Python 3.11 and 3.12" src="https://img.shields.io/badge/Python-3.11%20%7C%203.12-1F2A44">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-E3A33B">
</p>

Fabric HorizonDB is the serverless PostgreSQL database that arrived in Microsoft Fabric as a public preview at Microsoft Ignite, in November 2026. This repository tries every extension it ships with, on one small and believable data set: HorizonRetail, a bike shop with customers, products, orders and support tickets.

You get two scripts that create and fill the database, a notebook that adds data on demand, **one notebook per extension** with a short scenario, a support-queue triage with Microsoft **Decision-1.1**, and a 41-slide deck that puts Fabric HorizonDB next to Fabric SQL database, Azure HorizonDB, Azure Database for PostgreSQL and Azure DocumentDB.

The notebooks run in Fabric as Python notebooks, and the same files run in Jupyter on your machine. Everything signs in with Microsoft Entra ID; the repository holds no key, no password and no tenant information.

## How the pieces fit

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Segoe UI, Helvetica, Arial, sans-serif", "fontSize": "15px", "primaryTextColor": "#1F2A44", "lineColor": "#5B6B82", "edgeLabelBackground": "#FFFFFF", "clusterBkg": "#F4F6F9", "clusterBorder": "#D5DBE5"}}}%%
flowchart LR
    subgraph repo["This repository"]
        direction TB
        S["scripts/<br/>provision · load_data · publish_fabric"]
        N["notebooks/<br/>01 to 12"]
    end
    subgraph fabric["Fabric workspace, folder HorizonDemo"]
        direction TB
        FN["12 Python notebooks"]
        LH[("HorizonRetailLake<br/>helper package + settings")]
        DB[("HorizonRetail<br/>Fabric HorizonDB, PostgreSQL 17")]
        OL[("OneLake mirror<br/>Delta tables")]
        EP["SQL analytics endpoint"]
    end
    subgraph foundry["Microsoft Foundry"]
        M["gpt-6-luna<br/>text-embedding-3-large<br/>Decision-1.1"]
    end
    S -- "Fabric REST API" --> DB
    S -- "publish" --> FN
    S -- "copy" --> LH
    LH -. "import" .-> FN
    FN -- "Fabric token" --> DB
    FN -- "Cognitive Services token" --> M
    DB -- "azure_cdc" --> OL
    OL --> EP
    DB -- "pg_fabric_fdw" --> EP
    N -. "same code, run locally" .-> DB

    classDef code fill:#FFFFFF,stroke:#5B6B82,color:#1F2A44
    classDef db fill:#1F2A44,stroke:#1F2A44,color:#FFFFFF
    classDef lake fill:#C9D6E8,stroke:#C9D6E8,color:#1F2A44
    classDef ai fill:#FFFFFF,stroke:#E3A33B,stroke-width:2px,color:#1F2A44
    class S,N,FN,EP code
    class DB db
    class LH,OL lake
    class M ai
    linkStyle 6 stroke:#E3A33B,stroke-width:3px
```

Navy is the database, light blue is OneLake, and the amber arrow is the one path that writes to OneLake: the mirror.

## Data model

`scripts/load_data.py` creates four tables and two views. Notebook 01 adds product descriptions and the `support_tickets` table. Results of the search and AI notebooks go to side tables (`product_embeddings`, `ticket_embeddings`, `product_pitches`, `ticket_insights`, `ticket_triage`, `daily_revenue`), which keeps `vector` columns out of the core tables: OneLake mirroring skips that type.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Segoe UI, Helvetica, Arial, sans-serif", "primaryColor": "#C9D6E8", "primaryTextColor": "#1F2A44", "primaryBorderColor": "#1F2A44", "lineColor": "#5B6B82", "attributeBackgroundColorOdd": "#FFFFFF", "attributeBackgroundColorEven": "#F4F6F9", "tertiaryColor": "#F4F6F9"}}}%%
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

The views `customer_revenue` and `product_sales` sum orders per customer and per product, without cancelled orders. Company names are the fictitious brands Microsoft uses in its samples.

## Before you start

* A Fabric workspace on a capacity, with the tenant setting **PostgreSQL database (preview)** turned on.
* A Microsoft Foundry resource with three deployments: a chat model (`gpt-6-luna` here), `text-embedding-3-large` and `Decision-1.1`. Your account needs a data-plane role on it, for example *Cognitive Services OpenAI User*.
* Python 3.11 or later and the Azure CLI on your machine, for the first three steps.
* Node.js 18 or later, only if you want to rebuild the deck.

## Run it in Microsoft Fabric

```bash
git clone <this-repository-url>
cd HorizonDBRetail
python -m venv .venv
.venv\Scripts\activate             # Windows
source .venv/bin/activate          # macOS, Linux
pip install -r requirements.txt

cp .env.example .env               # your workspace id, Foundry endpoint, later the server host
az login --use-device-code --tenant <tenant-id>

python scripts/provision.py        # folder HorizonDemo + database HorizonRetail, prints the server host
python scripts/load_data.py        # schema and the first 300 orders
python scripts/publish_fabric.py   # lakehouse, helper package, 12 notebooks in HorizonDemo
```

Then open the **HorizonDemo** folder in your workspace and run the notebooks in order, starting with `01_add_data`. Each one is a Fabric Python notebook with the `HorizonRetailLake` lakehouse attached: its first cell installs the three packages Fabric does not ship (`psycopg`, `openai`, `typesafe-sdk`) and imports the helper package from the lakehouse. Run as Fabric jobs on 30 November 2026, each notebook took between 2 and 4 minutes, session start included; `08_azure_cdc` takes longer because it waits for the mirror.

To run all of them from your machine as Fabric jobs instead, use `python scripts/publish_fabric.py --run`, or name a few: `--run 02_vector 11_pg_trgm`.

Only the database creator can connect during the preview, so publish and run with the account that ran `provision.py`.

## Run it on your machine

After the same first steps, open `notebooks/` in VS Code or Jupyter. The setup cell finds the package in the repository and signs in through your Azure CLI session. Nothing else changes.

## Notebooks

| # | Notebook | Extension | Scenario |
| --- | --- | --- | --- |
| 01 | `01_add_data` | | Product descriptions, new customers, recent orders and 400 support tickets. Run it again to add more. |
| 02 | `02_vector` | `vector` 0.8.7 | A shopper types "light bike for city commuting" and gets the e-bike, though no word matches. |
| 03 | `03_pg_diskann` | `pg_diskann` 0.7.3 | Similar support tickets through a DiskANN index, with recall and latency against an exact scan. |
| 04 | `04_pg_textsearch` | `pg_textsearch` 1.5.1 | BM25 keyword search on tickets, compared with `ILIKE`, then hybrid search with reciprocal rank fusion. |
| 05 | `05_azure_ai` | `azure_ai` 2.5.6 | Sales pitches, a yes/no filter and fields pulled from tickets. Why the in-database calls need a key, and the keyless way around it. |
| 06 | `06_pg_durable` | `pg_durable` 0.2.7 | A daily revenue refresh as a durable workflow, a durable timer and a step that fails. |
| 07 | `07_pg_fabric_fdw` | `pg_fabric_fdw` | Revenue by month and segment computed by Fabric from the mirror, joined with live data. |
| 08 | `08_azure_cdc` | `azure_cdc` 1.16 | Which tables are mirrored to OneLake, whether changes stream, and how long a new order takes to arrive. |
| 09 | `09_pg_qs` | `pg_qs` | Query Store: the heaviest statements of the last 7 days, interval by interval. |
| 10 | `10_pg_stat_statements` | `pg_stat_statements` 1.11 | An N+1 query pattern from an ORM, caught in the statistics. |
| 11 | `11_pg_trgm` | `pg_trgm` 1.6 | "Contso Retial" and "watter bottle" found despite the typos, with a GIN index. |
| 12 | `12_decision_triage` | Decision-1.1 | Probabilities of urgency, churn risk and refund request for each open ticket, then the queue sorted in SQL. |

The notebooks are committed without outputs.

## Signing in: two tokens

Every call uses a Microsoft Entra token for one of two audiences.

* **Fabric token** (Power BI audience). It calls the Fabric REST API, and it is the PostgreSQL password. Fabric HorizonDB also accepts a PostgreSQL-only token, but `pg_fabric_fdw` reuses the session token to read OneLake and refuses that one. One Fabric token for everything keeps it simple.
* **Cognitive Services token**. It calls the Foundry models: the OpenAI-compatible endpoint and Decision-1.1.

In a Fabric notebook, `notebookutils.credentials.getToken` provides both. On your machine they come from the Azure CLI session. `horizondb_retail/auth.py` hides the difference.

### Why azure_ai is the one thing that does not run in SQL

`azure_ai` calls models straight from SQL (`ai.embed`, `ai.generate`, `ai.is_true`, `ai.extract`). In Fabric HorizonDB, a model you register yourself with `model_registry.model_add` only accepts an **API key**. Managed identity is reserved for models the service provisions, and our database had none. If your tenant enforces keyless Foundry resources, as ours does by policy, that path is closed. The notebooks call the same models from Python with Entra ID and store the results in PostgreSQL. Notebook 05 shows the refused registration and keeps the key-based SQL in comments.

## What we observed in the preview

Checked on 29 and 30 November 2026, F16 capacity, Central US. Preview behavior changes; treat this as dated notes.

| Area | Observation |
| --- | --- |
| Provisioning | Creating the database together with its `pgschema` definition was rejected (`PgSchemaRequestRejected`). Creating it empty and running the DDL afterwards works. |
| Access | Only the creator can connect. Sharing the Fabric item does not give anyone PostgreSQL access. |
| Fabric notebooks | Python notebooks reach the database on port 5432. `psycopg`, `openai` and `typesafe-sdk` are not preinstalled. `notebookutils` returns Fabric and Cognitive Services tokens, not PostgreSQL-only ones. |
| Vector search | On 16 products, each test question ranked the expected product first. DiskANN on 400 tickets: mean recall@10 of 0.99, about 0.8 ms against 1.8 ms for an exact scan (server time). |
| BM25 | With bound parameters, wrap the text in `to_bm25query(text, index)`, or the planner reports that it found no BM25 index. |
| pg_durable | Workflows, durable timers and error reporting work, although the Fabric docs do not cover the extension yet. |
| Fabric data | `pg_fabric_fdw` sends joins, filters and simple aggregates to Fabric as T-SQL. Foreign tables are read-only. |
| Mirroring | Tables report `OK`, which only means they are eligible. Fabric's *Monitor replication* pane still said *Running*, but every table's last completed batch dated from the first evening (29 November, 19:57 UTC): the two initial loads arrived, with their inserts, updates and deletes, and nothing after. In the database, `azure_cdc` tracked no publication, there was no replication slot, and tables created later, such as `support_tickets`, were never added. The database pauses when idle; the change stream did not come back after it resumed. Compare *Last completed* with your own last write, not only the status; notebook 08 prints the database side of this check. |
| Query Store | Statement text is hidden (`[REDACTED: insufficient privilege]`). Joining `query_id` with `pg_stat_statements.queryid` gives back the text of your own statements. |
| pg_stat_statements | `pg_stat_statements_reset()` is not allowed. The N+1 pattern showed 150 calls for 4.5 ms of server time, and 16.8 s on the client; the single query took 0.11 s. |
| Decision-1.1 | "The payment integration still fails. Please help today." scored 99.7 % for urgency. On 40 open tickets, payment tickets averaged 0.73 urgency and refund tickets 0.96 for "asks for money back". |

## The deck

`deck/HorizonDB_Comparisons_Nov2026.pptx` covers architecture, comparisons, scaling and sharding, this hands-on work (physical data model and load scripts included), one slide per extension, and an extension matrix across services with a source link for every cell. To rebuild it after an edit:

```bash
cd deck
npm install
npm run build
```

## Cleaning up

* Drop what the notebooks created with `DROP SCHEMA horizon_sample CASCADE;`, or drop only the side tables.
* Delete the `HorizonRetail` item to remove the database, its mirror and its SQL analytics endpoint. Delete `HorizonRetailLake` and the notebooks in `HorizonDemo` the same way.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). In short: no secrets or personal data in commits, and clear notebook outputs before you push.

## License

[MIT](LICENSE). This is a community sample, not an official Microsoft product. Fabric HorizonDB is in preview, so features and limits can change before general availability. All data is synthetic.
