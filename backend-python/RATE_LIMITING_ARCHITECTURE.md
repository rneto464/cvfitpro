# Rate Limiting Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT (Browser/Mobile)                      │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                                │ HTTP Request
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                        FASTAPI APPLICATION                       │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐   │
│  │            1. Request Arrives at Endpoint              │   │
│  │               /api/v1/analyze                          │   │
│  └────────────────────┬───────────────────────────────────┘   │
│                       │                                         │
│                       ▼                                         │
│  ┌────────────────────────────────────────────────────────┐   │
│  │     2. Rate Limit Middleware (rate_limit.py)           │   │
│  │                                                         │   │
│  │  ┌─────────────────────────────────────────────┐      │   │
│  │  │  get_identifier(request)                    │      │   │
│  │  │  ├─ Check request.state.user_id             │      │   │
│  │  │  ├─ Check X-API-Key header                  │      │   │
│  │  │  └─ Fallback to IP address                  │      │   │
│  │  │  Returns: "user:123", "key:abc", "ip:1.2.3"│      │   │
│  │  └─────────────────────────────────────────────┘      │   │
│  │                       │                                │   │
│  │                       ▼                                │   │
│  │  ┌─────────────────────────────────────────────┐      │   │
│  │  │  get_user_tier(request)                     │      │   │
│  │  │  ├─ Check is_premium flag                   │      │   │
│  │  │  ├─ Check user_id exists                    │      │   │
│  │  │  └─ Default to "free"                       │      │   │
│  │  │  Returns: "free", "authenticated", "premium"│      │   │
│  │  └─────────────────────────────────────────────┘      │   │
│  │                       │                                │   │
│  │                       ▼                                │   │
│  │  ┌─────────────────────────────────────────────┐      │   │
│  │  │  get_tier_limits(tier)                      │      │   │
│  │  │  Returns tier-specific limits:              │      │   │
│  │  │  - analyses_per_day                         │      │   │
│  │  │  - requests_per_hour                        │      │   │
│  │  │  - burst_per_10s                            │      │   │
│  │  └─────────────────────────────────────────────┘      │   │
│  └────────────────────┬───────────────────────────────────┘   │
│                       │                                         │
│                       ▼                                         │
│  ┌────────────────────────────────────────────────────────┐   │
│  │        3. slowapi Limiter (In-Memory Storage)          │   │
│  │                                                         │   │
│  │  ┌───────────────────────────────────────────┐        │   │
│  │  │  Check Daily Limit                        │        │   │
│  │  │  Key: "analyze:user:123"                  │        │   │
│  │  │  Limit: 5/day (free), 20/day (auth)      │        │   │
│  │  └───────────────┬───────────────────────────┘        │   │
│  │                  │                                     │   │
│  │  ┌───────────────▼───────────────────────────┐        │   │
│  │  │  Check Hourly Limit                       │        │   │
│  │  │  Key: "user:123"                          │        │   │
│  │  │  Limit: 10/hour (free), 50/hour (auth)   │        │   │
│  │  └───────────────┬───────────────────────────┘        │   │
│  │                  │                                     │   │
│  │  ┌───────────────▼───────────────────────────┐        │   │
│  │  │  Check Burst Limit                        │        │   │
│  │  │  Key: "user:123"                          │        │   │
│  │  │  Limit: 1/10s (free), 5/10s (auth)       │        │   │
│  │  └───────────────┬───────────────────────────┘        │   │
│  │                  │                                     │   │
│  │                  ├── Within Limits? ──────────┐       │   │
│  │                  │                             │       │   │
│  │                  ▼ NO                          ▼ YES  │   │
│  │         ┌────────────────┐         ┌─────────────┐   │   │
│  │         │ RATE LIMITED   │         │  ALLOWED    │   │   │
│  │         └────────┬───────┘         └──────┬──────┘   │   │
│  └──────────────────┼────────────────────────┼──────────┘   │
│                     │                         │              │
│                     ▼                         ▼              │
│  ┌──────────────────────────────┐  ┌────────────────────┐  │
│  │  4a. Rate Limit Handler      │  │ 4b. Continue to    │  │
│  │  (custom_rate_limit_handler) │  │ Endpoint Handler   │  │
│  │                               │  │                    │  │
│  │  - Get tier info              │  │ - Process request  │  │
│  │  - Get upgrade info           │  │ - Return analysis  │  │
│  │  - Format error response      │  │                    │  │
│  │  - Return 429 status          │  │                    │  │
│  └──────────────┬────────────────┘  └────────────────────┘  │
│                 │                                            │
└─────────────────┼────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                    5. Usage Tracking                             │
│                   (rate_limit_helpers.py)                        │
│                                                                  │
│  RateLimitTracker:                                              │
│  - Track all requests                                           │
│  - Count rate limit hits                                        │
│  - Identify abuse patterns                                      │
│  - Generate analytics                                           │
└─────────────────────────────────────────────────────────────────┘
```

## Request Flow Details

### Flow 1: Successful Request (Within Limits)

```
Client Request
    ↓
FastAPI Endpoint (/api/v1/analyze)
    ↓
Rate Limit Middleware
    ↓ [Get Identifier]
    ├─ Check user_id → "user:123" (if authenticated)
    ├─ Check API key → "key:abc123" (if present)
    └─ Get IP → "ip:192.168.1.1" (fallback)
    ↓ [Get Tier]
    ├─ is_premium? → "premium" (if true)
    ├─ user_id? → "authenticated" (if present)
    └─ else → "free"
    ↓ [Get Limits]
    └─ Load tier-specific limits
    ↓
slowapi Limiter
    ↓ [Check Daily Limit] ✓ 3/5 used
    ↓ [Check Hourly Limit] ✓ 2/10 used
    ↓ [Check Burst Limit] ✓ 1/1 used
    ↓
✓ ALL CHECKS PASSED
    ↓
Track Usage (RateLimitTracker)
    ↓
Continue to Endpoint Handler
    ↓
Process Analysis
    ↓
Return Response (200 OK)
    ↓
Client Receives Result
```

### Flow 2: Rate Limited Request (Exceeded)

```
Client Request
    ↓
FastAPI Endpoint (/api/v1/analyze)
    ↓
Rate Limit Middleware
    ↓ [Get Identifier] → "ip:192.168.1.1"
    ↓ [Get Tier] → "free"
    ↓ [Get Limits] → 5/day, 10/hour, 1/10s
    ↓
slowapi Limiter
    ↓ [Check Daily Limit] ✗ 6/5 EXCEEDED!
    ↓
✗ RATE LIMIT EXCEEDED
    ↓
custom_rate_limit_handler()
    ↓ [Build Error Response]
    ├─ Get tier info
    ├─ Get retry-after time
    ├─ Get upgrade suggestions
    └─ Get upgrade benefits
    ↓
Track Rate Limit Hit (RateLimitTracker)
    ↓
Return 429 Response
    {
      "error": "rate_limit_exceeded",
      "message": "Rate limit exceeded for free tier",
      "retry_after_seconds": "86340",
      "upgrade_info": {
        "url": "/sign-up",
        "benefits": [...]
      }
    }
    ↓
Client Receives Error
    ↓
Frontend Shows Upgrade Modal
```

## Component Responsibilities

### 1. Rate Limit Middleware (`app/middleware/rate_limit.py`)

**Responsibilities:**
- Identify users (user ID > API key > IP)
- Determine user tier (free/authenticated/premium)
- Get tier-specific limits
- Create limiter instance
- Handle rate limit errors
- Format error responses with upgrade info

**Key Functions:**
- `get_identifier(request)`: Returns unique identifier
- `get_user_tier(request)`: Returns tier level
- `get_tier_limits(tier)`: Returns limit configuration
- `create_limiter()`: Creates slowapi Limiter instance
- `custom_rate_limit_handler()`: Handles 429 errors

### 2. Rate Limit Helpers (`app/utils/rate_limit_helpers.py`)

**Responsibilities:**
- Track usage statistics
- Identify abuse patterns
- Calculate reset times
- Format duration strings
- Provide analytics

**Key Classes:**
- `RateLimitTracker`: In-memory usage tracking

**Key Functions:**
- `track_request()`: Log request
- `track_rate_limit_hit()`: Log rate limit hit
- `get_usage_stats()`: Get user statistics
- `get_top_users()`: Get heavy users
- `get_abuse_candidates()`: Identify abuse

### 3. slowapi Limiter (External Library)

**Responsibilities:**
- Store rate limit counters
- Check limits against thresholds
- Raise RateLimitExceeded exceptions
- Add rate limit headers

**Storage:**
- MVP: In-memory (single instance)
- Production: Redis (multi-instance)

### 4. Configuration (`app/config.py`)

**Responsibilities:**
- Load environment variables
- Provide centralized configuration
- Validate settings

**Settings:**
- `rate_limit_enabled`: Enable/disable
- `free_analyses_per_day`: Free tier daily limit
- `auth_analyses_per_day`: Auth tier daily limit
- `premium_analyses_per_day`: Premium tier daily limit
- (Plus hourly and burst limits)

### 5. Models (`app/models.py`)

**Responsibilities:**
- Define request/response schemas
- Validate data types
- Document API contracts

**Models:**
- `RateLimitStatus`: Current user status
- `RateLimitInfo`: All tier information
- `TierLimits`: Tier limit configuration
- `RateLimitError`: Error response structure

## Data Flow

### Storage Structure (In-Memory)

```
Memory Storage (slowapi):
{
  "analyze:user:123": {
    "count": 3,
    "reset_time": "2026-02-03T00:00:00"
  },
  "user:123": {
    "count": 15,
    "reset_time": "2026-02-02T15:00:00"
  },
  "ip:192.168.1.1": {
    "count": 5,
    "reset_time": "2026-02-03T00:00:00"
  }
}

Usage Tracking (RateLimitTracker):
{
  "user:123": {
    "first_seen": "2026-02-01T10:00:00",
    "last_seen": "2026-02-02T14:30:00",
    "total_requests": 45,
    "by_endpoint": {
      "/analyze": 30,
      "/extract-keywords": 15
    },
    "by_tier": {
      "authenticated": 45
    },
    "rate_limit_hits": 2
  }
}
```

## Tier Comparison Table

| Feature                  | Free Tier    | Authenticated | Premium      |
|--------------------------|-------------|---------------|--------------|
| **Identifier**           | IP Address  | User ID       | User ID      |
| **Analyses per Day**     | 5           | 20 (4x)       | 100 (20x)    |
| **Requests per Hour**    | 10          | 50 (5x)       | 200 (20x)    |
| **Burst per 10 seconds** | 1           | 5 (5x)        | Unlimited    |
| **Cost per Month**       | Free        | Free          | $20          |
| **Upgrade Path**         | Sign Up     | Upgrade       | Enterprise   |

## Error Response Flow

```
Rate Limit Hit
    ↓
custom_rate_limit_handler()
    ↓
┌─────────────────────────────────────┐
│ Get Current State                   │
│ - tier = get_user_tier(request)    │
│ - identifier = get_identifier()    │
│ - limits = get_tier_limits(tier)   │
└─────────────────┬───────────────────┘
                  ↓
┌─────────────────────────────────────┐
│ Build Error Response                │
│ {                                   │
│   "error": "rate_limit_exceeded",   │
│   "current_tier": tier,             │
│   "retry_after_seconds": seconds,   │
│   "limits": {...},                  │
│   "suggestions": [...],             │
│   "upgrade_info": {...}             │
│ }                                   │
└─────────────────┬───────────────────┘
                  ↓
┌─────────────────────────────────────┐
│ Log Event                           │
│ logger.warning(                     │
│   "Rate limit exceeded - "          │
│   f"Tier: {tier}, Path: {path}"    │
│ )                                   │
└─────────────────┬───────────────────┘
                  ↓
┌─────────────────────────────────────┐
│ Raise HTTPException(429)            │
│ with error response                 │
└─────────────────────────────────────┘
                  ↓
Client Receives 429
```

## Monitoring & Analytics Flow

```
Every Request
    ↓
RateLimitTracker.track_request()
    ↓
┌──────────────────────────────────┐
│ Update Statistics                │
│ - Increment total_requests       │
│ - Update last_seen timestamp     │
│ - Track endpoint usage           │
│ - Track tier usage               │
└──────────────┬───────────────────┘
               ↓
    If Rate Limited
               ↓
RateLimitTracker.track_rate_limit_hit()
    ↓
┌──────────────────────────────────┐
│ Increment rate_limit_hits        │
└──────────────┬───────────────────┘
               ↓
Periodic Analysis
    ↓
┌──────────────────────────────────┐
│ GET /api/v1/rate-limit/analytics │
│                                  │
│ Returns:                         │
│ - Top users by requests          │
│ - Abuse candidates (high hits)   │
│ - System-wide statistics         │
└──────────────────────────────────┘
```

## Upgrade Path Visualization

```
┌──────────────────────────────────────────────────────────────┐
│                         FREE TIER                             │
│                      (5 analyses/day)                         │
│                                                               │
│  User hits limit → 429 Error → "Sign up for 4x more!"       │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼ Sign Up (Free)
┌──────────────────────────────────────────────────────────────┐
│                    AUTHENTICATED TIER                         │
│                     (20 analyses/day)                         │
│                                                               │
│  User hits limit → 429 Error → "Upgrade to Premium for 5x!" │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼ Upgrade ($20/month)
┌──────────────────────────────────────────────────────────────┐
│                      PREMIUM TIER                             │
│                    (100 analyses/day)                         │
│                                                               │
│  User hits limit → 429 Error → "Contact us for Enterprise"  │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼ Contact Sales
┌──────────────────────────────────────────────────────────────┐
│                    ENTERPRISE TIER                            │
│                    (Custom limits)                            │
└──────────────────────────────────────────────────────────────┘
```

## Production Architecture (with Redis)

```
┌─────────────────────────────────────────────────────────────┐
│                    Load Balancer                             │
└────────────────────┬────────────────────┬────────────────────┘
                     │                    │
        ┌────────────▼────────┐  ┌───────▼────────────┐
        │  FastAPI Instance 1 │  │ FastAPI Instance 2 │
        │  + Rate Limiter     │  │ + Rate Limiter     │
        └────────────┬────────┘  └───────┬────────────┘
                     │                    │
                     └──────────┬─────────┘
                                │
                    ┌───────────▼────────────┐
                    │   Redis (Shared)       │
                    │   - Rate limit counters│
                    │   - Distributed state  │
                    └────────────────────────┘
```

## File Structure

```
backend-python/
├── app/
│   ├── middleware/
│   │   ├── __init__.py
│   │   └── rate_limit.py ...................... Core rate limiting logic
│   ├── utils/
│   │   └── rate_limit_helpers.py .............. Tracking & analytics
│   ├── api/
│   │   └── routes.py .......................... Endpoints with rate limiting
│   ├── config.py .............................. Rate limit configuration
│   ├── main.py ................................ Limiter initialization
│   └── models.py .............................. Rate limit models
├── tests/
│   └── test_rate_limit.py ..................... Comprehensive tests
├── RATE_LIMITING.md ........................... Full documentation
├── RATE_LIMITING_QUICKSTART.md ................ Quick start guide
└── .env.example ............................... Configuration template
```

## Summary

The rate limiting system provides:

✅ **3-Tier Structure**: Free → Authenticated → Premium
✅ **Smart Identification**: User ID > API Key > IP Address
✅ **Multi-Level Limits**: Daily, Hourly, Burst protection
✅ **Clear Errors**: Actionable 429 responses with upgrade paths
✅ **Usage Tracking**: Analytics and abuse detection
✅ **Easy Configuration**: Environment variable based
✅ **Production Ready**: Redis-compatible for scaling

**Architecture Principles:**
- Fail-secure (deny by default)
- Progressive enhancement (better limits when authenticated)
- Clear monetization path (upgrade prompts)
- Comprehensive monitoring (usage analytics)
- Easy to configure (environment variables)
- Scalable design (Redis-ready)
