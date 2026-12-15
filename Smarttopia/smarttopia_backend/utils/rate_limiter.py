from collections import defaultdict, deque
from functools import wraps
import math
import threading
import time

from flask import current_app, jsonify, request


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter."""

    def __init__(self):
        self._lock = threading.Lock()
        self._buckets = defaultdict(deque)
        self._cleanup_counter = 0

    def is_allowed(self, key: str, limit: int, window_seconds: int):
        """Return (allowed, remaining, retry_after_seconds)."""
        if limit <= 0 or window_seconds <= 0:
            return True, 0, 0

        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= limit:
                retry_after = max(1, math.ceil(window_seconds - (now - bucket[0])))
                return False, 0, retry_after

            bucket.append(now)
            remaining = max(0, limit - len(bucket))

            self._cleanup_counter += 1
            if self._cleanup_counter >= 500:
                self._cleanup_stale_keys(cutoff)
                self._cleanup_counter = 0

            return True, remaining, 0

    def _cleanup_stale_keys(self, cutoff: float):
        stale_keys = [
            key
            for key, bucket in self._buckets.items()
            if not bucket or bucket[-1] <= cutoff
        ]
        for key in stale_keys:
            del self._buckets[key]

    def clear(self):
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def get_client_ip() -> str:
    """Extract client IP safely, respecting X-Forwarded-For when proxies are configured."""
    trusted_proxies = int(current_app.config.get("TRUSTED_PROXIES", 0) or 0)
    if trusted_proxies > 0:
        forwarded_for = request.headers.get("X-Forwarded-For", "")
        if forwarded_for:
            parts = [part.strip() for part in forwarded_for.split(",") if part.strip()]
            if parts:
                idx = max(0, len(parts) - trusted_proxies)
                return parts[idx]
    return request.remote_addr or "unknown"


def rate_limit(
    scope: str,
    limit_config_key: str,
    window_config_key: str,
    default_limit: int = 20,
    default_window: int = 60,
    message: str = "Too many requests. Please wait a moment and try again.",
):
    """Flask route decorator enforcing per-IP sliding-window rate limits."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if current_app.config.get("DISABLE_RATE_LIMITING"):
                return fn(*args, **kwargs)

            limit = int(current_app.config.get(limit_config_key, default_limit) or default_limit)
            window = int(current_app.config.get(window_config_key, default_window) or default_window)
            client_ip = get_client_ip()
            bucket_key = f"{scope}:{client_ip}"

            allowed, remaining, retry_after = rate_limiter.is_allowed(
                bucket_key, limit, window
            )

            if not allowed:
                response = jsonify({
                    "success": False,
                    "message": message,
                    "retry_after": retry_after,
                })
                response.status_code = 429
                response.headers["Retry-After"] = str(retry_after)
                response.headers["X-RateLimit-Limit"] = str(limit)
                response.headers["X-RateLimit-Remaining"] = "0"
                return response

            result = fn(*args, **kwargs)
            return result

        return wrapper

    return decorator
