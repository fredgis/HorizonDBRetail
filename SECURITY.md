# Security

## Reporting a problem

Please do not open a public issue for a security problem. Use **Security > Report a vulnerability** on the GitHub repository to send a private report.

## How the samples handle credentials

* Every call uses Microsoft Entra ID: `notebookutils` inside Fabric, the Azure CLI session (then the `DefaultAzureCredential` chain) on your machine. There is no password and no API key in the code.
* Settings come from `.env`, which `.gitignore` excludes. `.env.example` only holds placeholders. `scripts/publish_fabric.py` copies the Fabric and Foundry settings (host names, deployment names, no secret) to `Files/.env` in your own lakehouse.
* Tokens are requested per call and never printed or stored.
* Notebooks are committed without outputs, because outputs can show host names and user names.

If you register a model in the database with `model_registry.model_add` and an API key, the key is stored in the database's model registry. Prefer keyless access where your tenant allows it, and rotate any key that ends up in a notebook output or a log.
