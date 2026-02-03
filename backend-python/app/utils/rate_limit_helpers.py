"""
Rate Limit Helper Functions
Utility functions for rate limit tracking, analysis, and monitoring
"""

from typing import Dict, Optional, List
from datetime import datetime, timedelta
from fastapi import Request
import logging

logger = logging.getLogger(__name__)


class RateLimitTracker:
    """
    In-memory rate limit usage tracker.

    Production note: Replace with Redis for persistent tracking
    across multiple application instances.
    """

    def __init__(self):
        self._usage_data: Dict[str, Dict] = {}
        self._cleanup_threshold = 10000  # Clean up after N entries

    def track_request(self, identifier: str, endpoint: str, tier: str):
        """
        Track a rate-limited request for analytics.

        Args:
            identifier: User/IP identifier
            endpoint: Endpoint path
            tier: User tier (free, authenticated, premium)
        """
        now = datetime.now()

        if identifier not in self._usage_data:
            self._usage_data[identifier] = {
                "first_seen": now,
                "last_seen": now,
                "total_requests": 0,
                "by_endpoint": {},
                "by_tier": {},
                "rate_limit_hits": 0
            }

        data = self._usage_data[identifier]
        data["last_seen"] = now
        data["total_requests"] += 1
        data["by_endpoint"][endpoint] = data["by_endpoint"].get(endpoint, 0) + 1
        data["by_tier"][tier] = data["by_tier"].get(tier, 0) + 1

        # Periodic cleanup to prevent memory bloat
        if len(self._usage_data) > self._cleanup_threshold:
            self._cleanup_old_entries()

    def track_rate_limit_hit(self, identifier: str):
        """Track when a rate limit is hit."""
        if identifier in self._usage_data:
            self._usage_data[identifier]["rate_limit_hits"] += 1

    def get_usage_stats(self, identifier: str) -> Optional[Dict]:
        """Get usage statistics for an identifier."""
        return self._usage_data.get(identifier)

    def get_top_users(self, limit: int = 10) -> List[Dict]:
        """
        Get top users by request count.

        Returns:
            List of top users with their statistics
        """
        sorted_users = sorted(
            self._usage_data.items(),
            key=lambda x: x[1]["total_requests"],
            reverse=True
        )

        return [
            {
                "identifier": identifier,
                "total_requests": data["total_requests"],
                "rate_limit_hits": data["rate_limit_hits"],
                "last_seen": data["last_seen"].isoformat(),
                "days_active": (data["last_seen"] - data["first_seen"]).days
            }
            for identifier, data in sorted_users[:limit]
        ]

    def get_abuse_candidates(self, threshold_hits: int = 5) -> List[Dict]:
        """
        Identify potential abuse candidates.

        Args:
            threshold_hits: Minimum rate limit hits to be flagged

        Returns:
            List of identifiers with excessive rate limit hits
        """
        candidates = []

        for identifier, data in self._usage_data.items():
            if data["rate_limit_hits"] >= threshold_hits:
                candidates.append({
                    "identifier": identifier,
                    "total_requests": data["total_requests"],
                    "rate_limit_hits": data["rate_limit_hits"],
                    "hit_rate_percent": round(
                        (data["rate_limit_hits"] / data["total_requests"]) * 100, 2
                    ),
                    "first_seen": data["first_seen"].isoformat(),
                    "last_seen": data["last_seen"].isoformat()
                })

        return sorted(candidates, key=lambda x: x["rate_limit_hits"], reverse=True)

    def _cleanup_old_entries(self, days: int = 7):
        """
        Clean up entries older than specified days.

        Args:
            days: Remove entries not seen in this many days
        """
        cutoff = datetime.now() - timedelta(days=days)
        to_remove = [
            identifier
            for identifier, data in self._usage_data.items()
            if data["last_seen"] < cutoff
        ]

        for identifier in to_remove:
            del self._usage_data[identifier]

        if to_remove:
            logger.info(f"Cleaned up {len(to_remove)} old rate limit entries")

    def clear(self):
        """Clear all tracking data."""
        count = len(self._usage_data)
        self._usage_data.clear()
        logger.info(f"Cleared {count} rate limit tracking entries")
        return count


# Global tracker instance
_tracker = RateLimitTracker()


def get_tracker() -> RateLimitTracker:
    """Get the global rate limit tracker instance."""
    return _tracker


def calculate_reset_time(window: str) -> datetime:
    """
    Calculate when the rate limit window resets.

    Args:
        window: Rate limit window (e.g., "day", "hour", "10seconds")

    Returns:
        Datetime when the window resets
    """
    now = datetime.now()

    if window == "day":
        # Reset at midnight UTC
        tomorrow = now + timedelta(days=1)
        return tomorrow.replace(hour=0, minute=0, second=0, microsecond=0)
    elif window == "hour":
        # Reset at next hour
        next_hour = now + timedelta(hours=1)
        return next_hour.replace(minute=0, second=0, microsecond=0)
    elif "seconds" in window:
        # Extract seconds from string like "10seconds"
        seconds = int(window.replace("seconds", ""))
        return now + timedelta(seconds=seconds)

    # Default: 1 hour
    return now + timedelta(hours=1)


def get_remaining_quota(request: Request, endpoint_type: str) -> Dict:
    """
    Get remaining quota for the request.

    Note: In-memory rate limiting doesn't easily support quota checking
    without external state. This is a placeholder for Redis-based implementation.

    Args:
        request: FastAPI request
        endpoint_type: Type of endpoint (analyze, general, burst)

    Returns:
        Dictionary with quota information
    """
    from ..middleware.rate_limit import get_user_tier, get_tier_limits

    tier = get_user_tier(request)
    limits = get_tier_limits(tier)

    # For MVP, we can't check actual remaining quota with in-memory limiter
    # This would require Redis with GET commands
    return {
        "tier": tier,
        "limits": limits,
        "remaining": {
            "analyses_today": "N/A (upgrade to Redis for tracking)",
            "requests_this_hour": "N/A (upgrade to Redis for tracking)",
            "burst_available": "N/A (upgrade to Redis for tracking)"
        },
        "reset_times": {
            "daily": calculate_reset_time("day").isoformat(),
            "hourly": calculate_reset_time("hour").isoformat()
        },
        "note": "Real-time quota tracking requires Redis storage"
    }


def format_rate_limit_error(
    tier: str,
    limit_type: str,
    retry_after: int
) -> Dict:
    """
    Format a user-friendly rate limit error message.

    Args:
        tier: User tier
        limit_type: Type of limit hit (daily, hourly, burst)
        retry_after: Seconds until retry is allowed

    Returns:
        Formatted error dictionary
    """
    from ..middleware.rate_limit import get_tier_limits

    limits = get_tier_limits(tier)

    messages = {
        "daily": f"Daily analysis limit reached ({limits['analyses_per_day']} analyses/day)",
        "hourly": f"Hourly request limit reached ({limits['requests_per_hour']} requests/hour)",
        "burst": f"Too many requests too quickly (max {limits['burst_per_10s']} per 10 seconds)"
    }

    return {
        "error": "rate_limit_exceeded",
        "message": messages.get(limit_type, "Rate limit exceeded"),
        "limit_type": limit_type,
        "tier": tier,
        "retry_after_seconds": retry_after,
        "retry_after_formatted": format_duration(retry_after),
        "limits": limits
    }


def format_duration(seconds: int) -> str:
    """
    Format seconds into human-readable duration.

    Args:
        seconds: Duration in seconds

    Returns:
        Formatted string (e.g., "2 hours 30 minutes")
    """
    if seconds < 60:
        return f"{seconds} seconds"
    elif seconds < 3600:
        minutes = seconds // 60
        return f"{minutes} minute{'s' if minutes != 1 else ''}"
    elif seconds < 86400:
        hours = seconds // 3600
        minutes = (seconds % 3600) // 60
        if minutes > 0:
            return f"{hours} hour{'s' if hours != 1 else ''} {minutes} minute{'s' if minutes != 1 else ''}"
        return f"{hours} hour{'s' if hours != 1 else ''}"
    else:
        days = seconds // 86400
        hours = (seconds % 86400) // 3600
        if hours > 0:
            return f"{days} day{'s' if days != 1 else ''} {hours} hour{'s' if hours != 1 else ''}"
        return f"{days} day{'s' if days != 1 else ''}"


def log_rate_limit_metrics(identifier: str, endpoint: str, status: str):
    """
    Log rate limit metrics for monitoring and alerting.

    Args:
        identifier: User/IP identifier
        endpoint: Endpoint path
        status: Request status (allowed, limited)
    """
    logger.info(
        f"Rate limit metric - "
        f"Identifier: {identifier}, "
        f"Endpoint: {endpoint}, "
        f"Status: {status}"
    )


def get_rate_limit_summary() -> Dict:
    """
    Get overall rate limiting statistics.

    Returns:
        Dictionary with system-wide rate limit statistics
    """
    tracker = get_tracker()
    top_users = tracker.get_top_users(limit=5)
    abuse_candidates = tracker.get_abuse_candidates(threshold_hits=3)

    return {
        "total_tracked_identifiers": len(tracker._usage_data),
        "top_users": top_users,
        "potential_abuse": abuse_candidates,
        "abuse_candidate_count": len(abuse_candidates)
    }
