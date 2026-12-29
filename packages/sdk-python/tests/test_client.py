import io
import json
import sys
import unittest
import urllib.error
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from maxirate import MaxiRateApiError, MaxiRateClient  # noqa: E402


class _DummyResponse:
    def __init__(self, payload: dict, status: int = 200) -> None:
        self._body = json.dumps(payload).encode("utf-8")
        self.status = status

    def read(self) -> bytes:
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False


class MaxiRateClientTest(unittest.TestCase):
    def test_validates_options(self) -> None:
        with self.assertRaises(ValueError):
            MaxiRateClient("")
        with self.assertRaises(ValueError):
            MaxiRateClient("demo", base_url="ftp://invalid")

    def test_calls_endpoints_and_unwraps_envelope(self) -> None:
        recorded: list[tuple[str, str, bytes | None, str | None]] = []

        def fake_opener(req, timeout=25.0):
            recorded.append((req.get_method(), req.full_url, req.data, req.get_header("Authorization")))
            return _DummyResponse({"success": True, "data": {"ok": True}})

        client = MaxiRateClient(
            "demo_py_key",
            base_url="https://api.maxirez.com/api/v1/maxirate/",
            opener=fake_opener,
        )
        self.assertEqual(client.search_properties(city="Antalya", stars=5), {"ok": True})
        client.get_live_rates(property_id="p1", check_in="2027-07-15", nights=7, pos_country="de")
        client.list_destinations(limit=10)
        client.get_destination_index("antalya-belek", date_from="2027-07-01", nights=7)
        client.get_quota()

        self.assertEqual(
            recorded[0][1],
            "https://api.maxirez.com/api/v1/maxirate/properties/search?city=Antalya&stars=5",
        )
        self.assertEqual(recorded[0][3], "Bearer demo_py_key")
        self.assertEqual(recorded[1][0], "POST")
        body = json.loads((recorded[1][2] or b"{}").decode("utf-8"))
        self.assertEqual(body["propertyId"], "p1")
        self.assertEqual(body["posCountry"], "de")
        self.assertEqual(
            recorded[3][1],
            "https://api.maxirez.com/api/v1/maxirate/destinations/antalya-belek/index?from=2027-07-01&nights=7",
        )

    def test_raises_api_error_on_http_429(self) -> None:
        def fail_opener(req, timeout=25.0):
            body = json.dumps(
                {
                    "success": False,
                    "error": "RATE_LIMIT_EXCEEDED",
                    "message": "Slow down",
                    "retryAfter": 30,
                }
            ).encode("utf-8")
            raise urllib.error.HTTPError(req.full_url, 429, "Too Many Requests", {}, io.BytesIO(body))

        client = MaxiRateClient("demo", opener=fail_opener)
        with self.assertRaises(MaxiRateApiError) as ctx:
            client.get_quota()
        self.assertEqual(ctx.exception.status, 429)
        self.assertEqual(ctx.exception.code, "RATE_LIMIT_EXCEEDED")
        self.assertEqual(ctx.exception.retry_after, 30)

    def test_v2_daas_endpoints(self) -> None:
        recorded: list[tuple[str, str, bytes | None]] = []

        def fake_opener(req, timeout=25.0):
            recorded.append((req.get_method(), req.full_url, req.data))
            if "/download" in req.full_url:
                class _Raw:
                    status = 200
                    def read(self):
                        return b'{"hotelId":"h1"}\n'
                    def __enter__(self): return self
                    def __exit__(self, *_a): return False
                return _Raw()
            if req.full_url.endswith("/status"):
                return _DummyResponse({"success": True, "version": "2.0.0", "status": "operational"})
            return _DummyResponse({"success": True, "data": {"ok": True}})

        client = MaxiRateClient("demo_v2", opener=fake_opener)
        st = client.get_v2_status()
        self.assertEqual(st["version"], "2.0.0")
        self.assertEqual(st["status"], "operational")
        client.create_batch(items=[{"hotelId": "h1", "checkIn": "2027-07-01"}])
        client.get_batch("mrb_99")
        raw = client.download_batch("mrb_99", fmt="ndjson")
        client.get_rate_history(hotel_id="h1", days=365)
        client.decompose_package(origin="FRA", destination="AYT", check_in="2027-07-01", package_total=2000)
        client.create_checkout(plan_tier="daas_starter", customer_email="dev@rms.io")

        self.assertEqual(recorded[0][1], "https://api.maxirez.com/api/v2/maxirate/status")
        self.assertEqual(raw.strip(), '{"hotelId":"h1"}')
        self.assertEqual(recorded[4][1], "https://api.maxirez.com/api/v2/maxirate/rates/history?hotelId=h1&days=365")
        self.assertEqual(json.loads((recorded[6][2] or b"{}").decode("utf-8"))["provider"], "maxirez_pos")


if __name__ == "__main__":
    unittest.main()
