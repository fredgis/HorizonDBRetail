# Contributing

Thanks for taking the time. Issues and pull requests are welcome, especially:

* a scenario for an extension that is not covered yet (the allowlist also has `age`, `postgis`, `pg_cron`, `pg_partman` and more),
* fixes when the Fabric HorizonDB preview changes behavior,
* results from other regions or capacities.

## Ground rules

* **No secrets, no personal data.** Settings live in `.env`, which git ignores. Never commit keys, tokens, tenant or workspace IDs, server host names or user names.
* **Clear notebook outputs before you commit.** Outputs can contain host names and your user principal name. In Jupyter or VS Code, use *Clear All Outputs*, or run `nbstripout` on the notebooks.
* **Run what you change** against your own Fabric HorizonDB database, in Fabric (`python scripts/publish_fabric.py --run <notebook>`) and locally when you can, and say in the pull request which notebooks you ran and where.
* **Keep the samples small.** One scenario per notebook, plain SQL where possible, helpers in `horizondb_retail/` only when two notebooks need them.

## Development setup

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # macOS, Linux
pip install -r requirements.txt
cp .env.example .env            # then fill it in
```

To rebuild the deck after editing `deck/build_deck.js`:

```bash
cd deck
npm install
npm run build
```
