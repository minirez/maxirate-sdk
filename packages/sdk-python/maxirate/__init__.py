"""Thin zero-dependency Python client for the MaxiRate Hospitality Data API v1.1."""

from .client import API_PREFIX, DEFAULT_BASE_URL, MaxiRateApiError, MaxiRateClient

__all__ = ["MaxiRateClient", "MaxiRateApiError", "DEFAULT_BASE_URL", "API_PREFIX"]
__version__ = "1.1.2"
