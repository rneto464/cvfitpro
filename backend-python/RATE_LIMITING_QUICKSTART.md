# Rate Limiting Quick Start Guide

## 5-Minute Setup

### 1. Install Dependencies

```bash
cd backend-python
pip install -r requirements.txt
```

This installs `slowapi==0.1.9` along with other dependencies.

### 2. Configure Environment

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Edit `.env`:
```bash
# Rate Limiting
RATE_LIMIT_ENABLED=true

# Free tier (IP-based)
FREE_ANALYSES_PER_DAY=5
FREE_REQUESTS_PER_HOUR=10
FREE_BURST_PER_10S=1

# Authenticated tier
AUTH_ANALYSES_PER_DAY=20
AUTH_REQUESTS_PER_HOUR=50
AUTH_BURST_PER_10S=5

# Premium tier
PREMIUM_ANALYSES_PER_DAY=100
PREMIUM_REQUESTS_PER_HOUR=200
PREMIUM_BURST_PER_10S=999
```

### 3. Start Server

```bash
uvicorn app.main:app --reload
```

The rate limiter is automatically initialized on startup.

### 4. Test Rate Limiting

Open your browser or use curl:

```bash
# Check rate limit status
curl http://localhost:8000/api/v1/rate-limit/status

# Get all tier limits
curl http://localhost:8000/api/v1/rate-limit/limits

# Try exceeding free tier limit (6th request will fail)
for i in {1..6}; do
  echo "Request $i"
  curl -X POST http://localhost:8000/api/v1/analyze \
    -H "Content-Type: application/json" \
    -d '{
      "resume_text": "Software Engineer with 5 years experience in Python, FastAPI, React. Built scalable APIs serving 1M+ users. Strong problem-solving and team collaboration skills.",
      "job_description": "Looking for Senior Software Engineer with Python experience. Must have FastAPI knowledge and API design skills."
    }'
  sleep 1
done
```

## Understanding the Output

### Successful Response (Requests 1-5)
```json
{
  "score": 85,
  "interpretation": {...},
  "keywords": {...}
}
```

### Rate Limited Response (Request 6)
```json
{
  "error": "rate_limit_exceeded",
  "message": "Rate limit exceeded for free tier",
  "current_tier": "free",
  "retry_after_seconds": "86340",
  "limits": {
    "analyses_per_day": 5,
    "requests_per_hour": 10,
    "burst_limit": 1
  },
  "suggestions": [
    "Sign in for higher limits (20 analyses/day)",
    "Upgrade to Premium for 100 analyses/day",
    "Wait 86340 seconds before retrying"
  ],
  "upgrade_info": {
    "message": "Sign up for free to get 4x more analyses",
    "url": "/sign-up",
    "benefits": [...]
  }
}
```

## API Endpoints

### Check Your Rate Limit Status

```bash
curl http://localhost:8000/api/v1/rate-limit/status
```

**Response:**
```json
{
  "tier": "free",
  "identifier_type": "ip",
  "limits": {
    "analyses_per_day": 5,
    "requests_per_hour": 10,
    "burst_per_10s": 1
  },
  "usage": {
    "total_requests": 3,
    "rate_limit_hits": 0
  },
  "upgrade_available": true
}
```

### View All Tier Limits

```bash
curl http://localhost:8000/api/v1/rate-limit/limits
```

### View Analytics (Admin)

```bash
curl http://localhost:8000/api/v1/rate-limit/analytics
```

## Testing Different Tiers

### Test as Free User (Default)
```bash
# Just make requests without authentication
curl http://localhost:8000/api/v1/rate-limit/status
# tier: "free"
```

### Test as Authenticated User

To test authenticated tier, you need to mock the user state. In production, this would come from your authentication system (Clerk, Auth0, etc.).

For testing, modify the request:
```python
# In your route handler, set user state:
request.state.user_id = "test_user_123"
request.state.is_premium = False
```

### Test as Premium User

```python
# In your route handler:
request.state.user_id = "premium_user_456"
request.state.is_premium = True
```

## Integration with Frontend

### React Example

```typescript
// src/hooks/useRateLimit.ts
import { useState, useEffect } from 'react';

interface RateLimitStatus {
  tier: 'free' | 'authenticated' | 'premium';
  limits: {
    analyses_per_day: number;
    requests_per_hour: number;
  };
  usage: {
    total_requests: number;
  };
  upgrade_available: boolean;
}

export function useRateLimit() {
  const [status, setStatus] = useState<RateLimitStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/v1/rate-limit/status')
      .then(res => res.json())
      .then(data => {
        setStatus(data);
        setLoading(false);
      });
  }, []);

  return { status, loading };
}

// Usage in component:
function AnalysisPage() {
  const { status } = useRateLimit();

  return (
    <div>
      {status && (
        <div className="rate-limit-badge">
          <span>Tier: {status.tier}</span>
          <span>
            {status.usage.total_requests} / {status.limits.requests_per_hour} requests
          </span>
          {status.upgrade_available && (
            <a href="/pricing">Upgrade</a>
          )}
        </div>
      )}
    </div>
  );
}
```

### Handle Rate Limit Errors

```typescript
async function analyzeResume(resume: string, jobDesc: string) {
  try {
    const response = await fetch('/api/v1/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resume_text: resume,
        job_description: jobDesc
      })
    });

    if (response.status === 429) {
      const error = await response.json();

      // Show upgrade modal
      showModal({
        title: 'Rate Limit Reached',
        message: error.message,
        suggestions: error.suggestions,
        upgradeUrl: error.upgrade_info?.url,
        benefits: error.upgrade_info?.benefits
      });

      return null;
    }

    return await response.json();
  } catch (error) {
    console.error('Analysis failed:', error);
    return null;
  }
}
```

## Customizing Rate Limits

### Adjust Limits in .env

```bash
# Increase free tier for testing
FREE_ANALYSES_PER_DAY=10
FREE_REQUESTS_PER_HOUR=20
```

### Disable Rate Limiting

```bash
RATE_LIMIT_ENABLED=false
```

### Bypass for Testing

```bash
# Set bypass key
RATE_LIMIT_BYPASS_KEY=my_secret_test_key
```

Then use in requests:
```bash
curl http://localhost:8000/api/v1/analyze \
  -H "X-Bypass-Rate-Limit: my_secret_test_key" \
  -H "Content-Type: application/json" \
  -d '{...}'
```

**WARNING**: Remove bypass key in production!

## Running Tests

```bash
# Run all rate limit tests
pytest tests/test_rate_limit.py -v

# Run specific test
pytest tests/test_rate_limit.py::TestFreeTierLimits::test_free_tier_identification -v

# Run with coverage
pytest tests/test_rate_limit.py --cov=app.middleware.rate_limit --cov-report=html
```

## Common Issues

### Issue: Rate limits not working

**Solution**: Check if enabled
```bash
# In .env
RATE_LIMIT_ENABLED=true
```

### Issue: Too restrictive limits

**Solution**: Increase limits in `.env`
```bash
FREE_ANALYSES_PER_DAY=10  # Increased
```

### Issue: Different IPs share limits

**Problem**: This shouldn't happen. Each IP gets separate limits.

**Debug**:
```bash
# Check identifier
curl http://localhost:8000/api/v1/rate-limit/status
# Look at "identifier_type": should be "ip"
```

### Issue: Authenticated users still see free tier

**Problem**: Authentication not passing user_id to request.state

**Solution**: Ensure your auth middleware sets:
```python
request.state.user_id = user_id_from_token
```

## Production Checklist

- [ ] Set `RATE_LIMIT_ENABLED=true`
- [ ] Remove or empty `RATE_LIMIT_BYPASS_KEY`
- [ ] Configure Redis for multi-instance deployments
- [ ] Add authentication to admin endpoints
- [ ] Monitor rate limit analytics
- [ ] Set up alerts for abuse patterns
- [ ] Test all three tiers
- [ ] Document limits in user-facing docs

## Next Steps

1. **Implement Authentication**: Integrate with Clerk/Auth0 to populate `request.state.user_id`
2. **Add Premium Tier**: Implement subscription logic to set `request.state.is_premium`
3. **Upgrade to Redis**: For production multi-instance deployments
4. **Add Monitoring**: Track rate limit hits and conversion rates
5. **Customize Error Pages**: Create beautiful upgrade prompts in UI

## Support

- Full documentation: `RATE_LIMITING.md`
- Tests: `tests/test_rate_limit.py`
- Configuration: `app/config.py`
- Middleware: `app/middleware/rate_limit.py`

## Architecture Diagram

```
┌─────────────────┐
│   Client        │
└────────┬────────┘
         │
         ▼
┌─────────────────────────┐
│  FastAPI Middleware     │
│  - Get identifier       │
│  - Determine tier       │
│  - Check limits         │
└────────┬────────────────┘
         │
         ▼
┌─────────────────────────┐
│  slowapi Limiter        │
│  - In-memory storage    │
│  - Fixed-window strategy│
└────────┬────────────────┘
         │
         ├─ Within limits? ─→ [Allow] ─→ Continue to endpoint
         │
         └─ Exceeded? ──────→ [Block] ─→ Return 429 error
                                          with upgrade info
```

## Summary

You now have a fully functional rate limiting system that:

- ✅ Prevents abuse with tiered limits
- ✅ Controls costs with daily/hourly caps
- ✅ Enables monetization with upgrade paths
- ✅ Provides clear error messages
- ✅ Tracks usage for analytics
- ✅ Easy to configure and extend

Start the server and try it out!
