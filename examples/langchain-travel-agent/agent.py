"""LangChain travel-agent tool wrappers for the MaxiRate Hospitality Data API v1.1.

Requires:
  pip install maxirate langchain-core
Set:
  export MAXIRATE_API_KEY="mr_live_..."
"""

from __future__ import annotations

import json
import os
from typing import Any

from maxirate import MaxiRateClient


def _build_client() -> MaxiRateClient:
    api_key = os.environ.get("MAXIRATE_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("Set MAXIRATE_API_KEY before running this example.")
    base_url = os.environ.get("MAXIRATE_BASE_URL", "https://api.maxirez.com")
    return MaxiRateClient(api_key=api_key, base_url=base_url)


def search_hotels(query: str, city: str = "", stars: int | None = None, limit: int = 5) -> str:
    """Search the shared MaxiRate hotel catalog and return JSON matches."""
    client = _build_client()
    result = client.search_properties(q=query, city=city or None, stars=stars, limit=limit)
    return json.dumps(result, ensure_ascii=False, indent=2)


def get_hotel_and_package_rates(
    property_id: str,
    check_in: str,
    nights: int = 7,
    adults: int = 2,
    pos_country: str = "de",
    device_type: str = "desktop",
) -> str:
    """Fetch normalized hotel-only and flight-inclusive package parity for a property."""
    client = _build_client()
    result = client.get_live_rates(
        property_id=property_id,
        check_in=check_in,
        nights=nights,
        adults=adults,
        pos_country=pos_country,
        device_type=device_type,
    )
    return json.dumps(result, ensure_ascii=False, indent=2)


def get_destination_demand_index(area_slug: str, nights: int = 7) -> str:
    """Fetch anonymized ADR, stop-sale ratio, and parity spread for a destination slug."""
    client = _build_client()
    result = client.get_destination_index(area_slug=area_slug, nights=nights)
    return json.dumps(result, ensure_ascii=False, indent=2)


def build_langchain_tools() -> list[Any]:
    """Return LangChain StructuredTool instances wrapping MaxiRate functions."""
    from langchain_core.tools import StructuredTool

    return [
        StructuredTool.from_function(search_hotels),
        StructuredTool.from_function(get_hotel_and_package_rates),
        StructuredTool.from_function(get_destination_demand_index),
    ]


if __name__ == "__main__":
    print(search_hotels("Rixos", city="Antalya", stars=5, limit=3))
