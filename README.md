<p align="center">
  <img src="assets/banner.svg" alt="HorizonDBRetail" width="100%">
</p>

<p align="center">
  <img alt="Fabric HorizonDB public preview" src="https://img.shields.io/badge/Fabric%20HorizonDB-preview-1F2A44">
  <img alt="PostgreSQL 17" src="https://img.shields.io/badge/PostgreSQL-17-1F2A44">
  <img alt="Runs in Fabric notebooks and locally" src="https://img.shields.io/badge/runs%20in-Fabric%20%7C%20Jupyter-1F2A44">
  <img alt="MIT license" src="https://img.shields.io/badge/license-MIT-E3A33B">
</p>

Fabric HorizonDB is the PostgreSQL that showed up in Microsoft Fabric at Ignite 2026. It ships with a bunch of extensions: vectors, BM25, DiskANN, durable workflows, a foreign data wrapper into Fabric, a OneLake mirror. We wanted to know which ones actually work, so we built a fake bike shop and wrote one notebook per extension.

Everything signs in with Microsoft Entra ID, and the repo holds no key, password or tenant ID.

## The extensions

| Extension | Notebook | What you'll see |
| --- | --- | --- |
| *start here* | [`01_add_data`](notebooks/01_add_data.ipynb) | more customers, recent orders, 400 support tickets |
| **`vector`** 0.8.7 | [`02_vector`](notebooks/02_vector.ipynb) | "light bike for city commuting" finds the e-bike, no shared word |
| **`pg_diskann`** 0.7.3 | [`03_pg_diskann`](notebooks/03_pg_diskann.ipynb) | similar tickets, recall@10 of 0.99 against an exact scan |
| **`pg_textsearch`** 1.5.1 | [`04_pg_textsearch`](notebooks/04_pg_textsearch.ipynb) | BM25 ranking on tickets, then hybrid search with vectors |
| **`azure_ai`** 2.5.6 | [`05_azure_ai`](notebooks/05_azure_ai.ipynb) | why it wants an API key, and the same jobs done keyless |
| **`pg_durable`** 0.2.7 | [`06_pg_durable`](notebooks/06_pg_durable.ipynb) | a workflow in SQL, a durable timer, a step that fails |
| **`pg_fabric_fdw`** | [`07_pg_fabric_fdw`](notebooks/07_pg_fabric_fdw.ipynb) | Fabric crunches the mirror, PostgreSQL joins the result |
| **`azure_cdc`** 1.16 | [`08_azure_cdc`](notebooks/08_azure_cdc.ipynb) | is the OneLake mirror really streaming? Ours wasn't |
| **`pg_qs`** | [`09_pg_qs`](notebooks/09_pg_qs.ipynb) | Query Store history, with the hidden SQL text recovered |
| **`pg_stat_statements`** 1.11 | [`10_pg_stat_statements`](notebooks/10_pg_stat_statements.ipynb) | an N+1 pattern: 150 queries nobody meant to send |
| **`pg_trgm`** 1.6 | [`11_pg_trgm`](notebooks/11_pg_trgm.ipynb) | "Contso Retial" still finds Contoso Retail |
| Decision-1.1 *(model)* | [`12_decision_triage`](notebooks/12_decision_triage.ipynb) | urgency, churn and refund odds for each open ticket |

## Show me

Real output from our runs, trimmed:

```text
02_vector            "light bike for city commuting"
                     E-Bike City M ............ 0.572
                     Touring-1000 Yellow 50 ... 0.436

03_pg_diskann        recall@10 vs exact scan: 0.99   (0.8 ms vs 1.8 ms, server time)

10_pg_stat_statements  N+1 loop: 150 calls, 4.5 ms in the database, 16.8 s on the client
                       one query instead: 0.11 s

11_pg_trgm           "Contso Retial"  -> Contoso Retail   0.38
                     "Wodgrove Bnak"  -> Woodgrove Bank   0.45

12_decision_triage   "The payment integration still fails. Please help today."
                     urgent: 99.7 %
```

## Run it in Fabric

You need a Fabric workspace with the tenant setting **PostgreSQL database (preview)** on, and a Microsoft Foundry resource with `gpt-6-luna`, `text-embedding-3-large` and `Decision-1.1` deployed. Point `AZURE_AI_CHAT_DEPLOYMENT` at another chat model if you prefer.

```bash
git clone <this-repo> && cd HorizonDBRetail
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                  # workspace id, Foundry endpoint
az login --use-device-code

python scripts/provision.py        # folder HorizonDemo + database HorizonRetail, prints the host for .env
python scripts/load_data.py        # schema and the first 300 orders
python scripts/publish_fabric.py   # lakehouse + the 12 notebooks, in HorizonDemo
```

Open **HorizonDemo** in Fabric, run `01_add_data`, then whatever looks fun. Or stay in the terminal and run them all as Fabric jobs: `python scripts/publish_fabric.py --run` (add names to run only some).

They are plain Python notebooks. The first cell installs `psycopg`, `openai` and `typesafe-sdk` (Fabric doesn't ship them) and imports the helper package from the `HorizonRetailLake` lakehouse. Run everything with the account that created the database: during the preview nobody else can connect.

## Run it on your laptop

Same steps up to `load_data.py`, then open `notebooks/` in VS Code or Jupyter. The setup cell notices it isn't in Fabric and uses your Azure CLI session instead.

## Things that bit us

Fabric HorizonDB preview, 29 and 30 November 2026. Some of this will be fixed by the time you read it.

* **The mirror said Running. It wasn't.** Fabric's replication monitor showed *Running* while every table's *Last completed* was stuck on the first evening. In the database, `azure_cdc` tracked no publication and there was no replication slot. Our guess: the database paused when idle and the change stream never came back. Trust the timestamp, not the badge. Notebook 08 checks this for you.
* **`pg_fabric_fdw` refuses a PostgreSQL-only token.** Sign in with a Fabric token (Power BI audience) instead. HorizonDB takes it as the password, the foreign tables accept it, and one connection does everything.
* **`azure_ai` wants an API key** for any model you register yourself; managed identity is reserved for models the service provisions. Our tenant blocks keys, so notebook 05 calls the same models from Python and writes the results back.
* **Inside a Fabric notebook,** `notebookutils` hands out Fabric and Cognitive Services tokens, but not the `ossrdbms-aad` audience that Azure Database for PostgreSQL uses. Another reason to use the Fabric token.
* **Query Store hides the SQL text** (`[REDACTED: insufficient privilege]`). Its `query_id` matches `pg_stat_statements.queryid`, which shows your own statements, so join them.
* **`pg_stat_statements_reset()` is off limits.** Diff two snapshots instead.
* **BM25 with bound parameters** fails with "no BM25 index found". Wrap the text: `to_bm25query(text, 'schema.index')`.
* **Creating the database with its schema in one REST call** is rejected (`PgSchemaRequestRejected`). Create it empty, then run the DDL.
* **`vector` columns are not mirrored.** Keep embeddings in side tables if you want the main tables in OneLake.

## Engine choice

Fabric HorizonDB isn't the only place this shop could live. The deck in [`deck/`](deck/HorizonDB_Comparisons_Nov2026.pptx) puts it next to Fabric SQL database, Azure HorizonDB, Flexible Server, elastic clusters and Azure DocumentDB, with a source for every claim.

<a href="https://view.officeapps.live.com/op/view.aspx?src=https%3A%2F%2Fraw.githubusercontent.com%2Ffredgis%2FHorizonDBRetail%2Fmain%2Fdeck%2FHorizonDB_Comparisons_Nov2026.pptx"><img src="assets/deck-preview.png" alt="Six slides from the comparison deck. Click to open all 41 in PowerPoint for the web." width="100%"></a>

**[Flip through all 41 slides in your browser](https://view.officeapps.live.com/op/view.aspx?src=https%3A%2F%2Fraw.githubusercontent.com%2Ffredgis%2FHorizonDBRetail%2Fmain%2Fdeck%2FHorizonDB_Comparisons_Nov2026.pptx)** with PowerPoint for the web, nothing to install. Or [download the .pptx](deck/HorizonDB_Comparisons_Nov2026.pptx).

The deck starts with this table (slide 3):

| Workload | Service | Why |
| --- | --- | --- |
| Production database inside Fabric | Fabric SQL database | generally available, multi-user security, backups, Git and pipelines |
| PostgreSQL experiments inside Fabric | **Fabric HorizonDB** (preview) | serverless, mirrored to OneLake, only the creator can connect for now |
| Large, write-heavy PostgreSQL in one Azure region | Azure HorizonDB | up to 192 vCores on the writer, 128 TB, reader nodes without data copies |
| Most PostgreSQL workloads, several regions, small budgets | PostgreSQL Flexible Server | every community version, cross-region replicas, Burstable tier |
| Relational data that outgrows one machine | PostgreSQL elastic clusters | Citus spreads tables and writes across nodes |
| Applications written for MongoDB | Azure DocumentDB | MongoDB protocol on PostgreSQL, sharding without downtime |
| JSON documents inside Fabric | Cosmos DB in Fabric | NoSQL API, mirrored to OneLake |

After that: one architecture slide per service (5 to 10), head-to-head comparisons (12 to 16), scaling and sharding (18 and 19), and which extension exists on which service (37 to 39). To rebuild it: `cd deck && npm install && npm run build`.

## Sign-in, in two lines

* **Fabric token** (Power BI audience): the PostgreSQL password, the Fabric REST API, and what `pg_fabric_fdw` passes on to read OneLake.
* **Cognitive Services token**: the Foundry models, both the OpenAI-compatible endpoint and Decision-1.1.

In Fabric both come from `notebookutils`, on your laptop from the Azure CLI. [`horizondb_retail/auth.py`](horizondb_retail/auth.py) is under 100 lines if you want the details.

## How it fits together

![Notebooks sign in to Fabric HorizonDB with a Fabric token and to Microsoft Foundry with a Cognitive Services token. azure_cdc mirrors the database to OneLake, and pg_fabric_fdw reads it back through the SQL analytics endpoint.](assets/architecture.svg)

Each arrow starts at the caller. The red dashed one is the path we couldn't use: `azure_ai` needs an API key for models you register yourself, and our tenant blocks keys.

## The data

A bike shop with a couple of dozen customers, 16 products, a few hundred orders and as many support tickets as you care to generate. Company names are Microsoft's fictitious brands.

![Data model, keys only: customers, orders, order_lines, products and support_tickets, plus two embedding side tables.](assets/data-model.svg)

Two views sit on top (`customer_revenue`, `product_sales`). Notebooks 05, 06 and 12 add more side tables: `product_pitches`, `ticket_insights`, `daily_revenue`, `refresh_log`, `ticket_triage`. Slide 22 of the deck shows the four core tables and the views with every column, type and index.

## What's in the box

```text
horizondb_retail/   settings, Entra tokens, PostgreSQL connection, data generator, Foundry calls
scripts/            provision.py, load_data.py, publish_fabric.py
notebooks/          01 to 12, committed without outputs
deck/               41-slide comparison deck (pptx) and the script that builds it
assets/             banner, diagrams, deck preview; python assets/diagrams.py redraws the diagrams
```

## Contributing

Pull requests welcome. Ideas: a notebook for an extension we skipped (`age`, `postgis`, `pg_cron` and `pg_partman` are on the allowlist), a fix when the preview changes behavior, results from another region. Clear notebook outputs before you push and keep `.env` out of git. [CONTRIBUTING.md](CONTRIBUTING.md) has the details, [SECURITY.md](SECURITY.md) the reporting route.

## License

[MIT](LICENSE). A community sample, not an official Microsoft product. All data is synthetic.
