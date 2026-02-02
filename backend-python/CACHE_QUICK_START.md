# Intelligent Caching System - Quick Start Guide

## What It Does

The caching system automatically caches ATS analysis results for identical resume+job combinations, providing:
- **60-80% cost reduction** on AI API calls
- **15-40x faster** response times for cached results
- **Automatic** - no client code changes needed

## Configuration

Add to `.env`:

```bash
CACHE_ENABLED=true
CACHE_MAX_SIZE=1000
CACHE_TTL_HOURS=24
CACHE_ENABLE_STATS=true
```

## How It Works

1. **First Request** (Cache Miss)
   ```bash
   POST /api/v1/analyze
   {
     "resume_text": "Software Engineer...",
     "job_description": "Looking for..."
   }
   ```
   - Response time: 3-8 seconds
   - Makes AI API call
   - Caches result
   - Response: `"_cached": false`

2. **Second Identical Request** (Cache Hit)
   ```bash
   POST /api/v1/analyze
   # Same resume_text and job_description
   ```
   - Response time: 50-200ms
   - Returns cached result
   - Response: `"_cached": true, "_cache_age_seconds": 120.5`

## Monitoring

### Check Cache Statistics
```bash
GET /api/v1/cache/stats
```

Response:
```json
{
  "cache": {
    "hits": 150,
    "misses": 50,
    "hit_rate_percent": 75.0,
    "current_size": 45,
    "estimated_cost_saved_usd": 4.50
  }
}
```

### View Top Entries
```bash
GET /api/v1/cache/entries/top?limit=10
```

### Clear Cache (Admin)
```bash
POST /api/v1/cache/clear
```

## Testing

Run comprehensive tests:
```bash
pytest tests/test_cache.py -v
```

Expected: `30 passed in ~8 seconds`

## Key Features

- **Content-Based Hashing**: Same resume+job = same cache key
- **Case-Insensitive**: "Python" and "python" treated as identical
- **Thread-Safe**: Works with async FastAPI
- **LRU Eviction**: Oldest entries removed when full
- **TTL Expiration**: Entries expire after configured time
- **Zero Dependencies**: Uses Python stdlib only

## Troubleshooting

### Cache not working?
1. Check `CACHE_ENABLED=true` in `.env`
2. Restart server after config changes
3. Ensure requests are identical (exact text match)
4. Check logs for initialization errors

### Low hit rate?
1. Increase `CACHE_TTL_HOURS` to 48-72
2. Increase `CACHE_MAX_SIZE` to 5000
3. Check `/cache/stats` for eviction rate

## Production Recommendations

```bash
# Production .env settings
CACHE_ENABLED=true
CACHE_MAX_SIZE=5000
CACHE_TTL_HOURS=48
CACHE_ENABLE_STATS=true
```

Monitor daily:
```bash
curl http://api/v1/cache/stats
```

## File Locations

- Cache Service: `app/services/cache_service.py`
- Hashing Utils: `app/utils/hashing.py`
- Configuration: `app/config.py`
- Tests: `tests/test_cache.py`
- API Routes: `app/api/routes.py`

## Migration to Redis (Future)

When needed (multiple instances, >70% hit rate):
1. Implement `RedisCache` class
2. Switch via `CACHE_BACKEND=redis` env var
3. Zero client code changes

## Support

- Check logs: Review application logs for cache operations
- Run tests: `pytest tests/test_cache.py -v`
- View stats: `GET /api/v1/cache/stats`
- Check this guide and main documentation
