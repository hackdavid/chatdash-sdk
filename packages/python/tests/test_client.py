import json

import httpx
import pytest

from chatdash import Chatdash, ChatdashError, __version__


def make_client(status, body, capture=None):
    def handler(request):
        if capture is not None:
            capture["request"] = request
        return httpx.Response(status, json=body)

    return Chatdash(
        api_key="cd_test_x",
        base_url="https://api.example",
        client=httpx.Client(transport=httpx.MockTransport(handler)),
    )


def test_requires_api_key(monkeypatch):
    monkeypatch.delenv("CHATDASH_API_KEY", raising=False)
    with pytest.raises(ValueError):
        Chatdash(api_key=None)


def test_send_posts_with_headers_and_defaults():
    cap = {}
    cd = make_client(
        200,
        {"channel": "whatsapp", "provider": "meta", "requests": [{"sourceBlock": "text"}], "preview": "hi", "warnings": [], "traceId": "t1"},
        cap,
    )
    res = cd.send(to="15551234567", message={"blocks": [{"type": "text", "text": "hi"}]})
    assert res["traceId"] == "t1"

    req = cap["request"]
    assert str(req.url) == "https://api.example/v1/send"
    assert req.method == "POST"
    assert req.headers["x-api-key"] == "cd_test_x"
    assert req.headers["x-chatdash-client"] == f"sdk-py/{__version__}"

    sent = json.loads(req.content)
    assert sent["channel"] == "whatsapp"  # default applied
    assert sent["provider"] == "meta"
    assert "defaults" not in sent  # None values stripped


def test_parse_targets_provider():
    cap = {}
    cd = make_client(200, {"kind": "message"}, cap)
    cd.parse({"any": "body"}, provider="slack")
    assert str(cap["request"].url) == "https://api.example/v1/parse?provider=slack"


def test_error_raises_chatdash_error():
    cd = make_client(429, {"error": "monthly_rich_render_limit", "message": "limit reached"})
    with pytest.raises(ChatdashError) as ei:
        cd.send(to="1", message={})
    assert ei.value.status == 429
    assert ei.value.code == "monthly_rich_render_limit"
