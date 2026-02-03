"""
Rate Limiting Middleware
Implements tiered rate limiting to prevent abuse and control API costs

Tiers:
- Free (IP-based): 5 analyses/day, 10 requests/hour, 1 per 10s burst
- Authenticated (User-based): 20 analyses/day, 50 requests/hour, 5 per 10s burst
- Premium (User-based): 100 analyses/day, 200 requests/hour, unlimited burst

Architecture:
- Uses slowapi for lightweight in-memory rate limiting (MVP)
- Production: Replace with Redis-backed storage for multi-instance deployments
- Custom key function supports user ID > API key > IP address priority
- Custom error handler provides upgrade paths for monetization
"""

from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from fastapi import Request, HTTPException
from typing import Optional
import hashlib
import logging

logger = logging.getLogger(__name__)


def get_identifier(request: Request) -> str:
    """
    Get unique identifier for rate limiting with priority hierarchy.

    Priority:
    1. User ID (from authenticated session/token)
    2. API Key (if implementing API key authentication)
    3. IP Address (fallback for unauthenticated users)

    Returns:
        Prefixed identifier string (user:xxx, key:xxx, or ip:xxx)
    """
    # 1. Try authenticated user ID (from Clerk/JWT token)
    if hasattr(request.state, "user_id") and request.state.user_id:
        user_id = request.state.user_id
        logger.debug(f"Rate limit identifier: user:{user_id}")
        return f"user:{user_id}"

    # 2. Try API key (if implementing API key auth)
    api_key = request.headers.get("X-API-Key")
    if api_key:
        # Hash for privacy - only store hash prefix
        key_hash = hashlib.sha256(api_key.encode()).hexdigest()[:16]
        logger.debug(f"Rate limit identifier: key:{key_hash}")
        return f"key:{key_hash}"

    # 3. Fallback to IP address (free tier)
    ip = get_remote_address(request)
    logger.debug(f"Rate limit identifier: ip:{ip}")
    return f"ip:{ip}"


def get_user_tier(request: Request) -> str:
    """
    Determine user tier for rate limiting.

    Returns:
        'free', 'authenticated', or 'premium'

    Logic:
    - Check if authenticated via request.state.user_id
    - Check premium status via request.state.is_premium or subscription check
    - Default to 'free' for unauthenticated users
    """
    # Check if authenticated
    if hasattr(request.state, "user_id") and request.state.user_id:
        # Check premium status
        if hasattr(request.state, "is_premium") and request.state.is_premium:
            logger.debug("User tier: premium")
            return "premium"

        logger.debug("User tier: authenticated")
        return "authenticated"

    logger.debug("User tier: free")
    return "free"


def get_tier_limits(tier: str) -> dict:
    """
    Get rate limit configuration for a specific tier.

    Returns:
        Dictionary with limit configuration for the tier
    """
    limits = {
        "free": {
            "analyses_per_day": 5,
            "requests_per_hour": 10,
            "burst_per_10s": 1,
            "description": "Limited access for unauthenticated users"
        },
        "authenticated": {
            "analyses_per_day": 20,
            "requests_per_hour": 50,
            "burst_per_10s": 5,
            "description": "Standard access for authenticated users"
        },
        "premium": {
            "analyses_per_day": 100,
            "requests_per_hour": 200,
            "burst_per_10s": "unlimited",
            "description": "Enhanced access for premium subscribers"
        }
    }
    return limits.get(tier, limits["free"])


def custom_rate_limit_handler(request: Request, exc: RateLimitExceeded):
    """
    Custom error handler for rate limit exceeded responses.

    Provides:
    - Clear error messages
    - Current tier information
    - Retry-After header compliance
    - Upgrade path information for monetization
    - Actionable guidance for users
    """
    tier = get_user_tier(request)
    identifier_type = get_identifier(request).split(":")[0]
    limits = get_tier_limits(tier)

    # Extract retry-after from exception if available
    retry_after = "unknown"
    if hasattr(exc, "detail") and "Retry after" in str(exc.detail):
        try:
            retry_after = str(exc.detail).split("Retry after ")[1].split(" ")[0]
        except:
            pass

    # Build helpful error response
    error_response = {
        "error": "rate_limit_exceeded",
        "message": f"Rate limit exceeded for {tier} tier",
        "current_tier": tier,
        "identifier_type": identifier_type,
        "retry_after_seconds": retry_after,
        "limits": {
            "analyses_per_day": limits["analyses_per_day"],
            "requests_per_hour": limits["requests_per_hour"],
            "burst_limit": limits["burst_per_10s"]
        },
        "suggestions": []
    }

    # Add tier-specific suggestions
    if tier == "free":
        error_response["suggestions"] = [
            "Sign in for higher limits (20 analyses/day)",
            "Upgrade to Premium for 100 analyses/day",
            f"Wait {retry_after} seconds before retrying"
        ]
        error_response["upgrade_info"] = {
            "message": "Sign up for free to get 4x more analyses",
            "url": "/sign-up",
            "benefits": [
                "20 analyses per day (vs 5)",
                "50 requests per hour (vs 10)",
                "Priority support"
            ]
        }
    elif tier == "authenticated":
        error_response["suggestions"] = [
            "Upgrade to Premium for 5x higher limits",
            f"Wait {retry_after} seconds before retrying",
            "Consider batching similar analyses"
        ]
        error_response["upgrade_info"] = {
            "message": "Upgrade to Premium for unlimited power",
            "url": "/pricing",
            "benefits": [
                "100 analyses per day (vs 20)",
                "200 requests per hour (vs 50)",
                "No burst limits",
                "Priority processing",
                "Advanced AI insights"
            ]
        }
    else:  # premium
        error_response["suggestions"] = [
            f"Wait {retry_after} seconds before retrying",
            "Contact support if you need enterprise limits"
        ]
        error_response["upgrade_info"] = {
            "message": "Need higher limits? Contact us for Enterprise plans",
            "url": "/contact"
        }

    # Log rate limit hit for monitoring
    logger.warning(
        f"Rate limit exceeded - Tier: {tier}, Identifier: {identifier_type}, "
        f"Path: {request.url.path}"
    )

    raise HTTPException(
        status_code=429,
        detail=error_response,
        headers={"Retry-After": str(retry_after)} if retry_after != "unknown" else {}
    )


def create_limiter() -> Limiter:
    """
    Create and configure the rate limiter instance.

    Configuration:
    - Uses in-memory storage for MVP (no Redis required)
    - Fixed-window strategy (simple and effective)
    - Custom key function for user/IP identification
    - Global fallback limit as safety net

    Production considerations:
    - Replace storage_uri with Redis: "redis://localhost:6379"
    - Use sliding window strategy for smoother limiting
    - Add distributed locking for multi-instance deployments
    """
    limiter = Limiter(
        key_func=get_identifier,
        default_limits=["200/hour"],  # Global safety net
        storage_uri="memory://",  # In-memory for MVP
        strategy="fixed-window",  # Simple window-based counting
        headers_enabled=True,  # Add X-RateLimit-* headers
    )

    logger.info("Rate limiter initialized with in-memory storage")
    return limiter


def check_rate_limit_bypass(request: Request) -> bool:
    """
    Check if request should bypass rate limiting.

    Use cases:
    - Testing/development environments
    - Internal monitoring/health checks
    - Administrative operations

    Security:
    - Only enabled in development
    - Requires secret bypass key
    - Logs all bypass attempts
    """
    from ..config import settings

    # Only allow bypass in development
    if not settings.rate_limit_enabled:
        return True

    # Check for bypass header (development only)
    bypass_key = request.headers.get("X-Bypass-Rate-Limit")
    if bypass_key and hasattr(settings, "rate_limit_bypass_key"):
        if bypass_key == settings.rate_limit_bypass_key:
            logger.warning(
                f"Rate limit bypassed - Path: {request.url.path}, "
                f"IP: {get_remote_address(request)}"
            )
            return True

    return False


def get_limit_for_tier(tier: str, endpoint_type: str) -> str:
    """
    Get rate limit string for specific tier and endpoint type.

    Args:
        tier: User tier (free, authenticated, premium)
        endpoint_type: Type of endpoint (analyze, general, status)

    Returns:
        Rate limit string (e.g., "5/day", "50/hour")
    """
    limits = get_tier_limits(tier)

    if endpoint_type == "analyze":
        return f"{limits['analyses_per_day']}/day"
    elif endpoint_type == "general":
        return f"{limits['requests_per_hour']}/hour"
    elif endpoint_type == "burst":
        burst = limits['burst_per_10s']
        if burst == "unlimited":
            return "999/10seconds"  # Effectively unlimited
        return f"{burst}/10seconds"

    return "100/hour"  # Default fallback


def add_rate_limit_headers(response, request: Request):
    """
    Add custom rate limit headers to response.

    Headers:
    - X-RateLimit-Tier: User's current tier
    - X-RateLimit-Identifier: Type of identifier used
    - X-RateLimit-Upgrade: URL to upgrade
    """
    tier = get_user_tier(request)
    identifier_type = get_identifier(request).split(":")[0]

    response.headers["X-RateLimit-Tier"] = tier
    response.headers["X-RateLimit-Identifier"] = identifier_type

    if tier != "premium":
        response.headers["X-RateLimit-Upgrade"] = "/pricing"

    return response
