"""Stdlib-only HTTP client for https://api.maxirez.com/api/v1/maxirate/*."""

from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Callable

DEFAULT_BASE_URL = "https://api.maxirez.com"
API_PREFIX = "/api/v1/maxirate"


class MaxiRateApiError(Exception):
    """Error raised on non-2xx responses from the MaxiRate Data API."""

    def __init__(
        self,
        message: str,
        *,
        status: int = 0,
        code: str = "API_ERROR",
        details: Any = None,
        retry_after: int | None = None,
        request_id: str | None = None,
    ) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.details = details
        self.retry_after = retry_after
        self.request_id = request_id


def _normalize_base_url(raw_base_url: str) -> str:
    base = (raw_base_url or DEFAULT_BASE_URL).strip().rstrip("/")
    if not (base.startswith("https://") or base.startswith("http://")):
        raise ValueError("MaxiRateClient base_url must start with http:// or https://")
    if base.endswith(API_PREFIX):
        return base[: -len(API_PREFIX)]
    return base


class MaxiRateClient:
    """Thin client calling the MaxiRate Hospitality Data API v1.1 over HTTPS."""

    def __init__(
        self,
        api_key: str,
        *,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = 25.0,
        opener: Callable[..., Any] | None = None,
    ) -> None:
        clean_key = (api_key or "").strip()
        if not clean_key:
            raise ValueError("MaxiRateClient requires a non-empty api_key")
        self.api_key = clean_key
        self.base_url = _normalize_base_url(base_url)
        self.timeout = timeout
        self._opener = opener or urllib.request.urlopen

    def request(
        self,
        method: str,
        path: str,
        *,
        query: dict[str, Any] | None = None,
        body: dict[str, Any] | None = None,
    ) -> Any:
        qs = ""
        if query:
            filtered = {k: str(v) for k, v in query.items() if v is not None and v != ""}
            if filtered:
                qs = "?" + urllib.parse.urlencode(filtered)

        url = f"{self.base_url}{API_PREFIX}{path}{qs}"
        headers = {
            "Accept": "application/json",
            "Authorization": f"Bearer {self.api_key}",
        }
        data = None
        if body is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode("utf-8")

        req = urllib.request.Request(url, data=data, headers=headers, method=method.upper())
        try:
            with self._opener(req, timeout=self.timeout) as resp:
                status = getattr(resp, "status", 200)
                raw = resp.read().decode("utf-8")
                payload = json.loads(raw) if raw else None
        except urllib.error.HTTPError as exc:
            raw = exc.read().decode("utf-8", errors="replace")
            try:
                payload = json.loads(raw) if raw else {}
            except json.JSONDecodeError:
                payload = {}
            code = str(payload.get("error") or payload.get("message") or f"HTTP_{exc.code}")
            msg = str(payload.get("message") or code)
            raise MaxiRateApiError(
                msg,
                status=exc.code,
                code=code,
                details=payload.get("details"),
                retry_after=payload.get("retryAfter"),
                request_id=payload.get("requestId"),
            ) from exc

        if isinstance(payload, dict) and "success" in payload:
            if payload.get("success") is False:
                code = str(payload.get("error") or payload.get("message") or "API_ERROR")
                raise MaxiRateApiError(
                    str(payload.get("message") or code),
                    status=status,
                    code=code,
                    details=payload.get("details"),
                    request_id=payload.get("requestId"),
                )
            return payload.get("data")
        return payload

    def search_properties(self, **params: Any) -> dict[str, Any]:
        """GET /properties/search"""
        return self.request("GET", "/properties/search", query=params)

    def get_live_rates(
        self,
        *,
        property_id: str,
        check_in: str,
        nights: int = 7,
        adults: int = 2,
        children: list[int] | None = None,
        product_type: str | None = None,
        markets: list[str] | None = None,
        channels: list[str] | None = None,
        pos_country: str | None = None,
        device_type: str | None = None,
        departure: str | None = None,
        max_cache_age_hours: float | None = None,
        allow_live: bool = True,
    ) -> dict[str, Any]:
        """POST /rates/live"""
        payload: dict[str, Any] = {
            "propertyId": property_id,
            "checkIn": check_in,
            "nights": nights,
            "adults": adults,
            "allowLive": allow_live,
        }
        if children is not None:
            payload["children"] = children
        if product_type:
            payload["productType"] = product_type
        if markets:
            payload["markets"] = markets
        if channels:
            payload["channels"] = channels
        if pos_country:
            payload["posCountry"] = pos_country
        if device_type:
            payload["deviceType"] = device_type
        if departure:
            payload["departure"] = departure
        if max_cache_age_hours is not None:
            payload["maxCacheAgeHours"] = max_cache_age_hours
        return self.request("POST", "/rates/live", body=payload)

    def list_destinations(self, *, city: str | None = None, limit: int | None = None) -> dict[str, Any]:
        """GET /destinations"""
        return self.request("GET", "/destinations", query={"city": city, "limit": limit})

    def get_destination_index(
        self,
        area_slug: str,
        *,
        date_from: str | None = None,
        date_to: str | None = None,
        nights: int | None = None,
    ) -> dict[str, Any]:
        """GET /destinations/:areaSlug/index"""
        slug = (area_slug or "").strip()
        if not slug:
            raise ValueError("area_slug is required")
        encoded = urllib.parse.quote(slug, safe="")
        return self.request(
            "GET",
            f"/destinations/{encoded}/index",
            query={"from": date_from, "to": date_to, "nights": nights},
        )

    def get_quota(self) -> dict[str, Any]:
        """GET /quota"""
        return self.request("GET", "/quota")
