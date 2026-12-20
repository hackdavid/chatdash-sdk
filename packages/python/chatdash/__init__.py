"""Official chatdash SDK — a thin client over the chatdash /v1 API."""

from .client import Chatdash, ChatdashError, __version__

__all__ = ["Chatdash", "ChatdashError", "__version__"]
