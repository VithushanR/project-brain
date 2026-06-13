from collections import defaultdict, deque
from threading import Lock
from time import monotonic

from app.core.config import get_settings

_requests: dict[str, deque[float]] = defaultdict(deque)
_lock = Lock()


def is_chat_rate_limited(client_id: str) -> bool:
    settings = get_settings()
    if settings.chat_rate_limit_requests <= 0:
        return False
    now = monotonic()
    cutoff = now - settings.chat_rate_limit_window_seconds
    with _lock:
        timestamps = _requests[client_id]
        while timestamps and timestamps[0] <= cutoff:
            timestamps.popleft()
        if len(timestamps) >= settings.chat_rate_limit_requests:
            return True
        timestamps.append(now)
    return False


def reset_rate_limiter() -> None:
    with _lock:
        _requests.clear()
