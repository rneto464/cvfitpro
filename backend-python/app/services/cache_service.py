"""
Intelligent Caching Service for ATS Analysis API
Reduces AI API costs and improves response times through content-based caching
"""

from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
from collections import OrderedDict
import threading
import logging
import json

from ..utils.hashing import generate_cache_key, calculate_content_fingerprint

logger = logging.getLogger(__name__)


class CacheEntry:
    """
    Individual cache entry with metadata
    """

    def __init__(self, result: Dict[str, Any], ttl: timedelta):
        self.result = result
        self.cached_at = datetime.now()
        self.expires_at = self.cached_at + ttl
        self.access_count = 0
        self.last_accessed = self.cached_at

    def is_expired(self) -> bool:
        """Check if entry has expired"""
        return datetime.now() >= self.expires_at

    def access(self) -> Dict[str, Any]:
        """Access the cached result and update metadata"""
        self.access_count += 1
        self.last_accessed = datetime.now()
        return self.result.copy()

    def age_seconds(self) -> float:
        """Get age of cache entry in seconds"""
        return (datetime.now() - self.cached_at).total_seconds()

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for JSON serialization"""
        return {
            "cached_at": self.cached_at.isoformat(),
            "expires_at": self.expires_at.isoformat(),
            "access_count": self.access_count,
            "last_accessed": self.last_accessed.isoformat(),
            "age_seconds": self.age_seconds(),
            "is_expired": self.is_expired()
        }


class AnalysisCache:
    """
    Thread-safe in-memory LRU cache for ATS analysis results.

    Features:
    - Content-based hashing (same resume+job = same key)
    - TTL expiration (configurable, default 24 hours)
    - LRU eviction (oldest unused entries removed when full)
    - Thread-safe operations (using threading.Lock)
    - Performance metrics tracking
    - Cost savings estimation

    Architecture:
    - Uses OrderedDict for O(1) access and efficient LRU
    - Separate lock for thread safety in async environment
    - Lazy expiration (checked on access, not background cleanup)

    Future Enhancement Path:
    - Implement CacheInterface protocol
    - Add RedisCache(CacheInterface) implementation
    - Switch via environment variable
    """

    def __init__(
        self,
        max_size: int = 1000,
        ttl_hours: int = 24,
        enable_stats: bool = True
    ):
        """
        Initialize cache with configuration.

        Args:
            max_size: Maximum number of entries before LRU eviction
            ttl_hours: Time-to-live in hours for each entry
            enable_stats: Whether to track performance statistics
        """
        self.cache: OrderedDict[str, CacheEntry] = OrderedDict()
        self.max_size = max_size
        self.ttl = timedelta(hours=ttl_hours)
        self.enable_stats = enable_stats
        self.lock = threading.Lock()  # Thread safety for async operations

        # Performance statistics
        self.stats = {
            "hits": 0,
            "misses": 0,
            "evictions": 0,
            "expirations": 0,
            "sets": 0,
            "errors": 0
        }

        logger.info(
            f"Initialized AnalysisCache: max_size={max_size}, "
            f"ttl={ttl_hours}h, stats_enabled={enable_stats}"
        )

    def get(
        self,
        resume_text: str,
        job_description: str
    ) -> Optional[Dict[str, Any]]:
        """
        Get cached analysis result if exists and not expired.

        Thread-safe operation that:
        1. Generates cache key from content
        2. Checks if key exists
        3. Validates TTL
        4. Updates LRU order
        5. Returns result with metadata

        Args:
            resume_text: Resume content
            job_description: Job description content

        Returns:
            Cached result dict if found and valid, None otherwise
        """
        try:
            key = generate_cache_key(resume_text, job_description)

            with self.lock:
                if key in self.cache:
                    entry = self.cache[key]

                    # Check expiration
                    if entry.is_expired():
                        # Remove expired entry
                        del self.cache[key]
                        if self.enable_stats:
                            self.stats["expirations"] += 1
                            self.stats["misses"] += 1
                        logger.debug(f"Cache expired: {key[:16]}...")
                        return None

                    # Cache hit - move to end (most recently used)
                    self.cache.move_to_end(key)

                    # Update statistics
                    if self.enable_stats:
                        self.stats["hits"] += 1

                    # Get result with metadata
                    result = entry.access()

                    logger.debug(
                        f"Cache hit: {key[:16]}... "
                        f"(age: {entry.age_seconds():.1f}s, "
                        f"accesses: {entry.access_count})"
                    )

                    return result

                # Cache miss
                if self.enable_stats:
                    self.stats["misses"] += 1
                logger.debug(f"Cache miss: {key[:16]}...")
                return None

        except Exception as e:
            logger.error(f"Cache get error: {e}", exc_info=True)
            if self.enable_stats:
                self.stats["errors"] += 1
            return None

    def set(
        self,
        resume_text: str,
        job_description: str,
        result: Dict[str, Any]
    ) -> bool:
        """
        Store analysis result in cache.

        Thread-safe operation that:
        1. Generates cache key
        2. Evicts oldest entry if at capacity
        3. Stores new entry with TTL
        4. Updates statistics

        Args:
            resume_text: Resume content
            job_description: Job description content
            result: Analysis result to cache

        Returns:
            True if successfully cached, False otherwise
        """
        try:
            key = generate_cache_key(resume_text, job_description)

            with self.lock:
                # Check if we need to evict (and key is not already present)
                if len(self.cache) >= self.max_size and key not in self.cache:
                    # Remove oldest entry (FIFO/LRU)
                    evicted_key, evicted_entry = self.cache.popitem(last=False)
                    if self.enable_stats:
                        self.stats["evictions"] += 1
                    logger.debug(
                        f"Cache eviction: {evicted_key[:16]}... "
                        f"(age: {evicted_entry.age_seconds():.1f}s, "
                        f"accesses: {evicted_entry.access_count})"
                    )

                # Create cache entry
                entry = CacheEntry(result, self.ttl)

                # Store in cache
                self.cache[key] = entry

                # Update statistics
                if self.enable_stats:
                    self.stats["sets"] += 1

                logger.debug(
                    f"Cache set: {key[:16]}... "
                    f"(size: {len(self.cache)}/{self.max_size})"
                )

                return True

        except Exception as e:
            logger.error(f"Cache set error: {e}", exc_info=True)
            if self.enable_stats:
                self.stats["errors"] += 1
            return False

    def clear(self) -> int:
        """
        Clear all cache entries.

        Returns:
            Number of entries cleared
        """
        with self.lock:
            count = len(self.cache)
            self.cache.clear()
            logger.info(f"Cache cleared: {count} entries removed")
            return count

    def remove(self, resume_text: str, job_description: str) -> bool:
        """
        Remove specific cache entry.

        Args:
            resume_text: Resume content
            job_description: Job description content

        Returns:
            True if entry was removed, False if not found
        """
        try:
            key = generate_cache_key(resume_text, job_description)

            with self.lock:
                if key in self.cache:
                    del self.cache[key]
                    logger.debug(f"Cache entry removed: {key[:16]}...")
                    return True
                return False

        except Exception as e:
            logger.error(f"Cache remove error: {e}")
            return False

    def cleanup_expired(self) -> int:
        """
        Remove all expired entries from cache.

        This is a manual cleanup operation. In production with high traffic,
        consider running this periodically via background task.

        Returns:
            Number of entries removed
        """
        try:
            with self.lock:
                expired_keys = [
                    key for key, entry in self.cache.items()
                    if entry.is_expired()
                ]

                for key in expired_keys:
                    del self.cache[key]
                    if self.enable_stats:
                        self.stats["expirations"] += 1

                if expired_keys:
                    logger.info(f"Cleaned up {len(expired_keys)} expired entries")

                return len(expired_keys)

        except Exception as e:
            logger.error(f"Cache cleanup error: {e}")
            return 0

    def get_stats(self) -> Dict[str, Any]:
        """
        Get comprehensive cache statistics.

        Returns:
            Dictionary with cache metrics including:
            - Hit/miss counts and rates
            - Current size and capacity
            - Eviction and expiration counts
            - Estimated cost savings
        """
        with self.lock:
            total_requests = self.stats["hits"] + self.stats["misses"]
            hit_rate = (
                (self.stats["hits"] / total_requests * 100)
                if total_requests > 0
                else 0.0
            )

            # Estimate cost savings
            # Assumption: ~$0.03 per analysis call (Claude 3.5 Sonnet)
            estimated_cost_per_call = 0.03
            estimated_savings = self.stats["hits"] * estimated_cost_per_call

            return {
                # Request statistics
                "hits": self.stats["hits"],
                "misses": self.stats["misses"],
                "total_requests": total_requests,
                "hit_rate_percent": round(hit_rate, 2),

                # Cache size
                "current_size": len(self.cache),
                "max_size": self.max_size,
                "utilization_percent": round(
                    (len(self.cache) / self.max_size * 100)
                    if self.max_size > 0
                    else 0,
                    2
                ),

                # Eviction/expiration
                "evictions": self.stats["evictions"],
                "expirations": self.stats["expirations"],
                "sets": self.stats["sets"],
                "errors": self.stats["errors"],

                # Cost savings
                "estimated_api_calls_saved": self.stats["hits"],
                "estimated_cost_saved_usd": round(estimated_savings, 2),

                # Configuration
                "ttl_hours": self.ttl.total_seconds() / 3600,
                "stats_enabled": self.enable_stats
            }

    def get_entry_info(
        self,
        resume_text: str,
        job_description: str
    ) -> Optional[Dict[str, Any]]:
        """
        Get metadata about a specific cache entry without accessing it.

        Useful for debugging and monitoring individual entries.

        Args:
            resume_text: Resume content
            job_description: Job description content

        Returns:
            Entry metadata dict or None if not found
        """
        try:
            key = generate_cache_key(resume_text, job_description)

            with self.lock:
                if key in self.cache:
                    entry = self.cache[key]
                    return {
                        "cache_key": key,
                        "exists": True,
                        **entry.to_dict()
                    }
                return {
                    "cache_key": key,
                    "exists": False
                }

        except Exception as e:
            logger.error(f"Error getting entry info: {e}")
            return None

    def get_top_entries(self, limit: int = 10) -> List[Dict[str, Any]]:
        """
        Get top N most accessed cache entries.

        Useful for analytics and understanding cache usage patterns.

        Args:
            limit: Maximum number of entries to return

        Returns:
            List of entry metadata sorted by access count
        """
        with self.lock:
            entries = [
                {
                    "cache_key": key[:16] + "...",
                    **entry.to_dict()
                }
                for key, entry in self.cache.items()
            ]

            # Sort by access count (descending)
            entries.sort(key=lambda x: x["access_count"], reverse=True)

            return entries[:limit]


# Global cache instance (singleton pattern)
_cache_instance: Optional[AnalysisCache] = None
_cache_lock = threading.Lock()


def get_cache(
    max_size: int = 1000,
    ttl_hours: int = 24,
    enable_stats: bool = True
) -> AnalysisCache:
    """
    Get or create global cache instance (thread-safe singleton).

    This ensures only one cache instance exists across the application,
    preventing memory waste and ensuring consistent statistics.

    Args:
        max_size: Maximum cache size (only used on first initialization)
        ttl_hours: TTL in hours (only used on first initialization)
        enable_stats: Whether to enable statistics (only used on first initialization)

    Returns:
        Global AnalysisCache instance
    """
    global _cache_instance

    if _cache_instance is None:
        with _cache_lock:
            # Double-check locking pattern
            if _cache_instance is None:
                _cache_instance = AnalysisCache(
                    max_size=max_size,
                    ttl_hours=ttl_hours,
                    enable_stats=enable_stats
                )
                logger.info("Global cache instance created")

    return _cache_instance


def reset_cache() -> None:
    """
    Reset global cache instance (for testing purposes).

    WARNING: This will clear all cached data and reset statistics.
    Should only be used in tests or explicit admin operations.
    """
    global _cache_instance

    with _cache_lock:
        if _cache_instance is not None:
            _cache_instance.clear()
            _cache_instance = None
            logger.warning("Global cache instance reset")
