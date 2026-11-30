"""Microsoft Foundry models called with Microsoft Entra ID only, no API keys.

Why not the azure_ai extension? In Fabric HorizonDB, azure_ai calls a model you register with
model_registry.model_add(), and for such bring-your-own models it only accepts
p_auth_type => 'subscription-key' with an API key. Managed identity is reserved for models the
service provisions itself. Tenants that enforce keyless Foundry resources (disableLocalAuth)
cannot use that path, so this module calls the models from Python with an Entra token and the
notebooks store the results in PostgreSQL.
"""
from __future__ import annotations

import inspect
from typing import Iterable

from openai import OpenAI

from . import auth, config


def _endpoint() -> str:
    return config.setting("AZURE_AI_ENDPOINT", required=True).rstrip("/")


def openai_client() -> OpenAI:
    """OpenAI client for the Foundry v1 endpoint, authenticated with an Entra token."""
    base_url = f"{_endpoint()}/openai/v1"
    provider = auth.token_provider(auth.AI_SCOPE)
    # Recent openai versions accept a callable and refresh the token on each request.
    if "Callable" in str(inspect.signature(OpenAI.__init__).parameters["api_key"].annotation):
        return OpenAI(base_url=base_url, api_key=provider)
    return OpenAI(base_url=base_url, api_key=provider())


def embed(texts: Iterable[str], dimensions: int | None = None, batch_size: int = 64) -> list[list[float]]:
    """Embeddings from the embedding deployment (text-embedding-3-large by default)."""
    client = openai_client()
    texts = list(texts)
    dimensions = dimensions or config.EMBEDDING_DIMENSIONS
    vectors: list[list[float]] = []
    for start in range(0, len(texts), batch_size):
        response = client.embeddings.create(
            model=config.EMBEDDING_DEPLOYMENT,
            input=texts[start:start + batch_size],
            dimensions=dimensions,
        )
        vectors.extend(item.embedding for item in response.data)
    return vectors


def generate(prompt: str, instructions: str | None = None, client: OpenAI | None = None) -> str:
    """One answer from the chat deployment (gpt-6-luna by default), through the Responses API."""
    client = client or openai_client()
    response = client.responses.create(
        model=config.CHAT_DEPLOYMENT,
        input=prompt,
        instructions=instructions,
    )
    return response.output_text.strip()


def is_true(statement: str, client: OpenAI | None = None) -> bool:
    """Yes or no judgement, the Python counterpart of ai.is_true()."""
    answer = generate(statement, "Answer with exactly one word: true or false.", client=client)
    return answer.lower().startswith("true")


def decision(states: Iterable[str], questions: dict[str, str]) -> list[dict[str, float]]:
    """Probabilities from Microsoft Decision-1.1 for each text and each yes or no question.

    questions maps a short name to an instruction, for example
    {"urgent": "Does this message convey urgency?"}.
    """
    from typesafe_sdk import Noul, TypeSafeClient

    results = []
    with TypeSafeClient(
        api_key=auth.token(auth.AI_SCOPE),
        base_url=f"{_endpoint()}/providers/microsoft",
        model=config.DECISION_DEPLOYMENT,
        timeout=60,
    ) as client:
        for state in states:
            response = client.system_one(
                state=state,
                questions={name: Noul(instructions=text) for name, text in questions.items()},
            )
            results.append({name: float(response.nouls[name].noul) for name in questions})
    return results


def to_vector_literal(values: Iterable[float]) -> str:
    """pgvector text format, for example '[0.1,0.2,0.3]'."""
    return "[" + ",".join(f"{v:.7f}" for v in values) + "]"
