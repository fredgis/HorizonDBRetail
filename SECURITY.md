# Security

## Reporting a problem

Please do not open a public issue for a security problem. Use **Security > Report a vulnerability** on the GitHub repository to send a private report.

## How the samples handle credentials

* Every call uses Microsoft Entra ID: the Azure CLI session first, then the `DefaultAzureCredential` chain. There is no password and no API key in the code.
* Settings come from `.env`, which `.gitignore` excludes. `.env.example` only holds placeholders.
* Tokens are requested per call and never printed or stored.
* Notebooks are committed without outputs, because outputs can show host names and user names.

If you register a model in the database with `model_registry.model_add` and an API key, the key is stored in the database's model registry. Prefer keyless access where your tenant allows it, and rotate any key that ends up in a notebook output or a log.
