"""chatdash — official Python SDK.

A thin client over the chatdash ``/v1`` API. One API key (sent as ``x-api-key``)
authenticates every call; the rendering engine runs on chatdash's servers, so this
package holds no credentials, never renders locally, and never drifts from the
engine. See https://chatdash.dev/docs.
"""

from __future__ import annotations

import os
from typing import Any, Dict, Optional

import httpx

__version__ = "0.1.0"
DEFAULT_BASE_URL = "https://chatdash.dev"


class ChatdashError(Exception):
    """Raised for any non-2xx response or transport failure."""

    def __init__(
        self,
        message: str,
        *,
        status: int,
        code: Optional[str] = None,
        details: Any = None,
        issues: Any = None,
        body: Any = None,
    ) -> None:
        super().__init__(message)
        self.status = status
        self.code = code
        self.details = details
        self.issues = issues
        self.body = body


def _compact(d: Dict[str, Any]) -> Dict[str, Any]:
    """Drop ``None`` values so server-side defaults apply (the API's optional
    fields accept absent, not null)."""
    return {k: v for k, v in d.items() if v is not None}


class Chatdash:
    """Client for the chatdash API.

    Args:
        api_key: your key (``cd_live_…`` / ``cd_test_…``). Falls back to
            ``CHATDASH_API_KEY``.
        base_url: API base URL. Falls back to ``CHATDASH_BASE_URL`` then
            ``https://chatdash.dev``.
        timeout: per-request timeout in seconds (default 30).
        client: an existing ``httpx.Client`` to reuse (optional).
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        *,
        base_url: Optional[str] = None,
        timeout: float = 30.0,
        client: Optional[httpx.Client] = None,
    ) -> None:
        self.api_key = api_key or os.environ.get("CHATDASH_API_KEY")
        if not self.api_key:
            raise ValueError(
                "A chatdash API key is required — pass api_key or set CHATDASH_API_KEY."
            )
        self.base_url = (
            base_url or os.environ.get("CHATDASH_BASE_URL") or DEFAULT_BASE_URL
        ).rstrip("/")
        self._client = client or httpx.Client(timeout=timeout)
        self._owns_client = client is None

    # --- API methods -------------------------------------------------------

    def send(
        self,
        *,
        message: Any,
        to: str,
        channel: str = "whatsapp",
        provider: str = "meta",
        defaults: Optional[Dict[str, Any]] = None,
        hints: Optional[Dict[str, Any]] = None,
        trace_id: Optional[str] = None,
        include: str = "full",
    ) -> Dict[str, Any]:
        """Render a message to a channel/provider's ready-to-send payload(s)."""
        return self._request(
            "POST",
            "/v1/send",
            _compact(
                {
                    "message": message,
                    "to": to,
                    "channel": channel,
                    "provider": provider,
                    "defaults": defaults,
                    "hints": hints,
                    "traceId": trace_id,
                    "include": include,
                }
            ),
        )

    def preview(
        self,
        *,
        message: Any,
        to: str,
        channel: str = "whatsapp",
        provider: str = "meta",
        defaults: Optional[Dict[str, Any]] = None,
        hints: Optional[Dict[str, Any]] = None,
        trace_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Render for preview only — text preview + warnings, no image hosting."""
        return self._request(
            "POST",
            "/v1/preview",
            _compact(
                {
                    "message": message,
                    "to": to,
                    "channel": channel,
                    "provider": provider,
                    "defaults": defaults,
                    "hints": hints,
                    "traceId": trace_id,
                }
            ),
        )

    def parse(self, webhook: Any, *, provider: str = "meta") -> Dict[str, Any]:
        """Normalize an inbound provider webhook into one event."""
        return self._request("POST", f"/v1/parse?provider={provider}", webhook)

    def capabilities(self, channel: Optional[str] = None) -> Dict[str, Any]:
        """The widget vocabulary and per-channel limits (optionally one channel)."""
        path = f"/v1/capabilities/{channel}" if channel else "/v1/capabilities"
        return self._request("GET", path)

    def health(self) -> Dict[str, Any]:
        """Liveness + the list of channels the server supports."""
        return self._request("GET", "/v1/health")

    # --- lifecycle ---------------------------------------------------------

    def close(self) -> None:
        if self._owns_client:
            self._client.close()

    def __enter__(self) -> "Chatdash":
        return self

    def __exit__(self, *exc: Any) -> None:
        self.close()

    # --- internals ---------------------------------------------------------

    def _request(self, method: str, path: str, body: Any = None) -> Any:
        headers = {
            "x-api-key": self.api_key,
            "x-chatdash-client": f"sdk-py/{__version__}",
            "accept": "application/json",
        }
        try:
            resp = self._client.request(
                method,
                self.base_url + path,
                json=body if body is not None else None,
                headers=headers,
            )
        except httpx.TimeoutException as exc:
            raise ChatdashError("Request timed out", status=0, code="timeout") from exc
        except httpx.HTTPError as exc:
            raise ChatdashError(str(exc) or "Network error", status=0, code="network") from exc

        data: Any = None
        if resp.content:
            try:
                data = resp.json()
            except ValueError:
                data = resp.text

        if resp.status_code >= 400:
            is_obj = isinstance(data, dict)
            msg = (data.get("message") or data.get("error")) if is_obj else f"HTTP {resp.status_code}"
            raise ChatdashError(
                str(msg),
                status=resp.status_code,
                code=data.get("error") if is_obj else None,
                details=data.get("details") if is_obj else None,
                issues=data.get("issues") if is_obj else None,
                body=data,
            )
        return data
