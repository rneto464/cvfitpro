# Rate Limiting System Documentation

## Overview

The ATS Analysis API implements a comprehensive tiered rate limiting system to prevent abuse, control costs, and enable monetization. The system uses IP-based limiting for free users and user-based limiting for authenticated users.

## Architecture

### Technology Stack
- **slowapi**: Lightweight FastAPI-native rate limiting library
- **Storage**: In-memory (MVP) - Redis recommended for production
- **Strategy**: Fixed-window rate limiting with multiple time windows

### Key Components

1. **app/middleware/rate_limit.py**: Core rate limiting logic
2. **app/utils/rate_limit_helpers.py**: Helper functions and tracking
3. **app/config.py**: Rate limit configuration
4. **app/api/routes.py**: Rate limit decorators on endpoints

## Rate Limit Tiers

### Free Tier (IP-based, Unauthenticated)
```
- 5 analyses per day
- 10 requests per hour
- 1 request per 10 seconds (burst protection)
- Identifier: IP address
```

**Use case**: Anonymous users testing the service

### Authenticated Tier (User-based, Signed-in)
```
- 20 analyses per day
- 50 requests per hour
- 5 requests per 10 seconds (burst protection)
- Identifier: User ID
```

**Use case**: Registered users with free accounts

### Premium Tier (User-based, Paid Subscribers)
```
- 100 analyses per day
- 200 requests per hour
- Unlimited burst (999 per 10 seconds)
- Identifier: User ID
```

**Use case**: Paid subscribers with enhanced access

## Identifier Priority

The system uses a hierarchy to identify users:

1. **User ID** (highest priority) - From authenticated session/JWT token
2. **API Key** - If implementing API key authentication
3. **IP Address** (fallback) - For unauthenticated users

```python
def get_identifier(request: Request) -> str:
    if hasattr(request.state, "user_id") and request.state.user_id:
        return f"user:{request.state.user_id}"

    api_key = request.headers.get("X-API-Key")
    if api_key:
        key_hash = hashlib.sha256(api_key.encode()).hexdigest()[:16]
        return f"key:{key_hash}"

    ip = get_remote_address(request)
    return f"ip:{ip}"
```

## Configuration

### Environment Variables

Add to `.env` file:

```bash
# Rate Limiting
RATE_LIMIT_ENABLED=true
RATE_LIMIT_BYPASS_KEY=your-secret-key-for-dev  # Dev only!

# Free Tier Limits
FREE_ANALYSES_PER_DAY=5
FREE_REQUESTS_PER_HOUR=10
FREE_BURST_PER_10S=1

# Authenticated Tier Limits
AUTH_ANALYSES_PER_DAY=20
AUTH_REQUESTS_PER_HOUR=50
AUTH_BURST_PER_10S=5

# Premium Tier Limits
PREMIUM_ANALYSES_PER_DAY=100
PREMIUM_REQUESTS_PER_HOUR=200
PREMIUM_BURST_PER_10S=999
```

### Programmatic Configuration

```python
from app.config import settings

# Check if rate limiting is enabled
if settings.rate_limit_enabled:
    print(f"Free tier: {settings.free_analyses_per_day} analyses/day")
```

## API Endpoints

### 1. Get Rate Limit Status

**GET** `/api/v1/rate-limit/status`

Get current rate limit status for the requesting user.

**Response:**
```json
{
  "tier": "free",
  "identifier_type": "ip",
  "limits": {
    "analyses_per_day": 5,
    "requests_per_hour": 10,
    "burst_per_10s": 1,
    "description": "Limited access for unauthenticated users"
  },
  "usage": {
    "total_requests": 3,
    "rate_limit_hits": 0,
    "note": "Real-time quota requires Redis storage"
  },
  "upgrade_available": true
}
```

### 2. Get All Rate Limits

**GET** `/api/v1/rate-limit/limits`

Get rate limits for all tiers (public information).

**Response:**
```json
{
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
  },
  "note": "Limits reset daily at midnight UTC. Upgrade for higher limits."
}
```

### 3. Get Rate Limit Analytics

**GET** `/api/v1/rate-limit/analytics`

Get analytics and abuse monitoring data (administrative).

**Response:**
```json
{
  "status": "ok",
  "analytics": {
    "total_tracked_identifiers": 142,
    "top_users": [
      {
        "identifier": "user:12345",
        "total_requests": 87,
        "rate_limit_hits": 2,
        "last_seen": "2026-02-02T10:30:00",
        "days_active": 3
      }
    ],
    "potential_abuse": [
      {
        "identifier": "ip:192.168.1.100",
        "total_requests": 50,
        "rate_limit_hits": 12,
        "hit_rate_percent": 24.0
      }
    ],
    "abuse_candidate_count": 1
  }
}
```

### 4. Clear Rate Limit Tracking

**POST** `/api/v1/rate-limit/clear-tracking`

Clear usage tracking data (administrative operation).

**Response:**
```json
{
  "status": "ok",
  "message": "Tracking data cleared successfully",
  "entries_removed": 142
}
```

## Rate Limit Error Responses

When a rate limit is exceeded, the API returns a 429 status code with detailed information:

### Free Tier Error
```json
{
  "error": "rate_limit_exceeded",
  "message": "Rate limit exceeded for free tier",
  "current_tier": "free",
  "identifier_type": "ip",
  "retry_after_seconds": "3600",
  "limits": {
    "analyses_per_day": 5,
    "requests_per_hour": 10,
    "burst_limit": 1
  },
  "suggestions": [
    "Sign in for higher limits (20 analyses/day)",
    "Upgrade to Premium for 100 analyses/day",
    "Wait 3600 seconds before retrying"
  ],
  "upgrade_info": {
    "message": "Sign up for free to get 4x more analyses",
    "url": "/sign-up",
    "benefits": [
      "20 analyses per day (vs 5)",
      "50 requests per hour (vs 10)",
      "Priority support"
    ]
  }
}
```

### Headers
- **Retry-After**: Seconds until rate limit resets
- **X-RateLimit-Tier**: Current user tier
- **X-RateLimit-Identifier**: Type of identifier (ip/user/key)

## Frontend Integration

### Check Rate Limit Before Request

```typescript
async function checkRateLimit(): Promise<RateLimitStatus> {
  const response = await fetch('/api/v1/rate-limit/status');
  return await response.json();
}

async function analyzeResume(resume: string, job: string) {
  // Check rate limit first
  const status = await checkRateLimit();

  if (status.usage.total_requests >= status.limits.requests_per_hour) {
    showUpgradeModal(status);
    return;
  }

  // Proceed with analysis
  try {
    const response = await fetch('/api/v1/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resume_text: resume, job_description: job })
    });

    if (response.status === 429) {
      const error = await response.json();
      handleRateLimitError(error);
      return;
    }

    return await response.json();
  } catch (error) {
    console.error('Analysis failed:', error);
  }
}
```

### Handle Rate Limit Errors

```typescript
interface RateLimitError {
  error: string;
  message: string;
  current_tier: string;
  retry_after_seconds: number;
  suggestions: string[];
  upgrade_info?: {
    message: string;
    url: string;
    benefits: string[];
  };
}

function handleRateLimitError(error: RateLimitError) {
  // Show modal with upgrade options
  const modal = {
    title: "Rate Limit Reached",
    message: error.message,
    tier: error.current_tier,
    retryAfter: formatDuration(error.retry_after_seconds),
    suggestions: error.suggestions,
    upgradeUrl: error.upgrade_info?.url,
    benefits: error.upgrade_info?.benefits
  };

  showModal(modal);
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} seconds`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours`;
  return `${Math.floor(seconds / 86400)} days`;
}
```

### Display Rate Limit Status in UI

```tsx
import { useEffect, useState } from 'react';

function RateLimitBadge() {
  const [status, setStatus] = useState<RateLimitStatus | null>(null);

  useEffect(() => {
    fetch('/api/v1/rate-limit/status')
      .then(res => res.json())
      .then(setStatus);
  }, []);

  if (!status) return null;

  return (
    <div className="rate-limit-badge">
      <span className="tier">{status.tier.toUpperCase()}</span>
      <span className="usage">
        {status.usage.total_requests} / {status.limits.requests_per_hour} requests
      </span>
      {status.upgrade_available && (
        <button onClick={() => window.location.href = '/pricing'}>
          Upgrade
        </button>
      )}
    </div>
  );
}
```

## Testing

### Run Tests

```bash
cd backend-python
pytest tests/test_rate_limit.py -v
```

### Test Coverage

The test suite covers:
- ✅ Free tier identification and limits
- ✅ Authenticated tier identification and limits
- ✅ Premium tier identification and limits
- ✅ Rate limit error responses
- ✅ Upgrade path information
- ✅ Usage tracking
- ✅ Abuse detection
- ✅ Helper functions
- ✅ Configuration validation
- ✅ API endpoints

### Manual Testing

```bash
# Install dependencies
pip install -r requirements.txt

# Start server
uvicorn app.main:app --reload

# Test free tier limit (5 analyses/day)
for i in {1..6}; do
  curl -X POST http://localhost:8000/api/v1/analyze \
    -H "Content-Type: application/json" \
    -d '{"resume_text":"..."", "job_description":"..."}' \
    && echo "Request $i succeeded" \
    || echo "Request $i failed (rate limited)"
done

# Check rate limit status
curl http://localhost:8000/api/v1/rate-limit/status

# Get all tier limits
curl http://localhost:8000/api/v1/rate-limit/limits
```

## Production Deployment

### Upgrade to Redis

For production, replace in-memory storage with Redis:

```python
# app/middleware/rate_limit.py

def create_limiter() -> Limiter:
    limiter = Limiter(
        key_func=get_identifier,
        default_limits=["200/hour"],
        storage_uri="redis://localhost:6379",  # Use Redis
        strategy="fixed-window",
        headers_enabled=True,
    )
    return limiter
```

### Environment Configuration

```bash
# Production .env
RATE_LIMIT_ENABLED=true
RATE_LIMIT_BYPASS_KEY=  # Empty in production!

# Redis connection
REDIS_URL=redis://your-redis-host:6379
```

### Monitoring

1. **Track rate limit hits**:
   - Log all 429 responses
   - Alert on excessive hits from single IP
   - Monitor abuse patterns

2. **Analytics**:
   - Use `/rate-limit/analytics` endpoint
   - Track conversion from free → authenticated → premium
   - Identify power users for targeted upgrades

3. **Adjust limits**:
   - Monitor AI API costs
   - Adjust limits based on server capacity
   - A/B test different tier configurations

### Security Considerations

1. **Remove bypass key** in production:
   ```bash
   RATE_LIMIT_BYPASS_KEY=  # Empty!
   ```

2. **Authenticate admin endpoints**:
   - `/rate-limit/analytics`
   - `/rate-limit/clear-tracking`

3. **Add DDoS protection**:
   - Use Cloudflare or AWS WAF
   - Implement IP blacklisting
   - Add CAPTCHA for suspicious patterns

## Cost Analysis

### Without Rate Limiting
- 1000 daily users × 10 analyses = 10,000 requests/day
- At $0.03/request = $300/day = $9,000/month
- Risk of abuse → unlimited cost

### With Rate Limiting
- Free tier: 1000 users × 5 analyses = 5,000 requests/day
- Authenticated: 200 users × 20 analyses = 4,000 requests/day
- Premium: 50 users × 30 avg analyses = 1,500 requests/day
- **Total**: 10,500 requests/day = $315/day = $9,450/month
- But with revenue from premium: 50 × $20/month = $1,000/month
- **Net cost**: $8,450/month (vs unlimited risk)

### ROI
- Prevents cost explosion
- Enables monetization
- Fair usage for all users
- Protects service quality

## Troubleshooting

### Rate Limit Not Working

1. Check if enabled:
   ```python
   from app.config import settings
   print(settings.rate_limit_enabled)  # Should be True
   ```

2. Verify slowapi installed:
   ```bash
   pip show slowapi
   ```

3. Check logs:
   ```bash
   tail -f logs/app.log | grep "rate limit"
   ```

### Users Getting Rate Limited Too Quickly

1. Check configuration:
   ```python
   from app.middleware.rate_limit import get_tier_limits
   print(get_tier_limits("free"))
   ```

2. Increase limits in `.env`:
   ```bash
   FREE_ANALYSES_PER_DAY=10  # Increased from 5
   ```

3. Verify user tier:
   ```bash
   curl http://localhost:8000/api/v1/rate-limit/status
   ```

### Rate Limits Reset Too Slowly

- Daily limits reset at midnight UTC
- Hourly limits reset at top of each hour
- Burst limits reset every 10 seconds

To change reset times, modify the strategy in `create_limiter()`.

## Future Enhancements

1. **Dynamic rate limits** based on server load
2. **Per-endpoint limits** (different for /analyze vs /health)
3. **Graduated limits** (first 3 requests fast, then slower)
4. **API key authentication** for programmatic access
5. **Usage dashboard** for users to track quota
6. **Alerts** when approaching limits
7. **Enterprise tier** with custom limits
8. **Geographic limits** (different limits per region)

## Support

For questions or issues:
- Check logs: `logs/app.log`
- Run tests: `pytest tests/test_rate_limit.py -v`
- Review configuration: `app/config.py`
- Check documentation: This file

## License

Part of the cvPro ATS Analysis API - Internal use only
