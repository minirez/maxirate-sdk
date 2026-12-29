"""Thin zero-dependency Python client for the MaxiRate Hospitality Data API v1 & v2."""

from .client import API_PREFIX, API_V2_PREFIX, DEFAULT_BASE_URL, MaxiRateApiError, MaxiRateClient

__all__ = ["MaxiRateClient", "MaxiRateApiError", "DEFAULT_BASE_URL", "API_PREFIX", "API_V2_PREFIX"]
__version__ = "2.0.0"
