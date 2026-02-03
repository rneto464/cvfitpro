"""
Comprehensive tests for caching system
Tests cache functionality, thread safety, TTL, LRU eviction, and performance
"""

import pytest
import time
from datetime import timedelta
from typing import Dict, Any

from app.services.cache_service import AnalysisCache, get_cache, reset_cache
from app.utils.hashing import (
    generate_cache_key,
    normalize_content,
    calculate_content_fingerprint
)


# ============================================================================
# Test Fixtures
# ============================================================================

@pytest.fixture
def sample_resume():
    """Sample resume text for testing"""
    return """
    John Doe
    Software Engineer

    EXPERIENCE:
    Senior Python Developer at Tech Corp (2020-2023)
    - Developed microservices using FastAPI and Django
    - Implemented CI/CD pipelines with Docker and Kubernetes
    - Led team of 5 developers

    SKILLS:
    Python, FastAPI, Django, Docker, Kubernetes, AWS, PostgreSQL
    """


@pytest.fixture
def sample_job():
    """Sample job description for testing"""
    return """
    Senior Python Developer

    REQUIREMENTS:
    - 5+ years Python experience
    - FastAPI and Django expertise
    - Docker and Kubernetes knowledge
    - AWS cloud experience
    - Strong leadership skills
    """


@pytest.fixture
def sample_analysis_result() -> Dict[str, Any]:
    """Sample analysis result for testing"""
    return {
        "score": 85,
        "score_breakdown": {
            "semantic_similarity": 35,
            "keyword_match": 25,
            "experience": 15,
            "format": 10
        },
        "interpretation": {
            "level": "excellent",
            "message": "Strong match"
        },
        "keywords": {
            "matched": ["Python", "FastAPI", "Docker"],
            "missing": ["AWS"]
        }
    }


@pytest.fixture
def cache_instance():
    """Fresh cache instance for each test"""
    cache = AnalysisCache(max_size=10, ttl_hours=1, enable_stats=True)
    yield cache
    # Cleanup
    cache.clear()


# ============================================================================
# Hashing Utilities Tests
# ============================================================================

class TestHashingUtilities:
    """Test content hashing and normalization"""

    def test_normalize_content(self):
        """Test text normalization"""
        text = "  Python   Developer  \n\n with   EXPERIENCE  "
        normalized = normalize_content(text)

        assert normalized == "python developer with experience"
        assert "  " not in normalized
        assert "\n" not in normalized

    def test_normalize_empty_string(self):
        """Test normalization of empty string"""
        assert normalize_content("") == ""
        assert normalize_content("   ") == ""

    def test_generate_cache_key_consistency(self, sample_resume, sample_job):
        """Test that same inputs produce same cache key"""
        key1 = generate_cache_key(sample_resume, sample_job)
        key2 = generate_cache_key(sample_resume, sample_job)

        assert key1 == key2
        assert len(key1) == 64  # SHA256 hex length

    def test_generate_cache_key_case_insensitive(self):
        """Test that cache keys are case insensitive"""
        resume1 = "Python Developer"
        resume2 = "python developer"
        job = "Looking for Python dev"

        key1 = generate_cache_key(resume1, job)
        key2 = generate_cache_key(resume2, job)

        assert key1 == key2

    def test_generate_cache_key_whitespace_insensitive(self):
        """Test that cache keys ignore extra whitespace"""
        resume1 = "Python   Developer"
        resume2 = "Python Developer"
        job = "Looking for dev"

        key1 = generate_cache_key(resume1, job)
        key2 = generate_cache_key(resume2, job)

        assert key1 == key2

    def test_generate_cache_key_different_inputs(self):
        """Test that different inputs produce different keys"""
        resume1 = "Python Developer"
        resume2 = "Java Developer"
        job = "Looking for dev"

        key1 = generate_cache_key(resume1, job)
        key2 = generate_cache_key(resume2, job)

        assert key1 != key2

    def test_calculate_content_fingerprint(self, sample_resume, sample_job):
        """Test content fingerprint calculation"""
        fingerprint = calculate_content_fingerprint(sample_resume, sample_job)

        assert "cache_key" in fingerprint
        assert "resume_length" in fingerprint
        assert "job_description_length" in fingerprint
        assert "estimated_tokens" in fingerprint
        assert "estimated_cost_usd" in fingerprint

        assert fingerprint["resume_length"] == len(sample_resume)
        assert fingerprint["estimated_tokens"] > 0


# ============================================================================
# Cache Basic Operations Tests
# ============================================================================

class TestCacheBasicOperations:
    """Test basic cache get/set operations"""

    def test_cache_initialization(self):
        """Test cache initialization with parameters"""
        cache = AnalysisCache(max_size=100, ttl_hours=12, enable_stats=True)

        assert cache.max_size == 100
        assert cache.ttl == timedelta(hours=12)
        assert cache.enable_stats is True

        stats = cache.get_stats()
        assert stats["hits"] == 0
        assert stats["misses"] == 0

    def test_cache_set_and_get(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test basic set and get operations"""
        # Set cache entry
        success = cache_instance.set(sample_resume, sample_job, sample_analysis_result)
        assert success is True

        # Get cache entry
        result = cache_instance.get(sample_resume, sample_job)
        assert result is not None
        assert result["score"] == sample_analysis_result["score"]

    def test_cache_miss(self, cache_instance, sample_resume):
        """Test cache miss returns None"""
        result = cache_instance.get(sample_resume, "Non-existent job")
        assert result is None

    def test_cache_statistics_hit(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test that cache statistics track hits"""
        cache_instance.set(sample_resume, sample_job, sample_analysis_result)
        cache_instance.get(sample_resume, sample_job)

        stats = cache_instance.get_stats()
        assert stats["hits"] == 1
        assert stats["misses"] == 0
        assert stats["hit_rate_percent"] == 100.0

    def test_cache_statistics_miss(self, cache_instance, sample_resume):
        """Test that cache statistics track misses"""
        cache_instance.get(sample_resume, "Non-existent job")

        stats = cache_instance.get_stats()
        assert stats["hits"] == 0
        assert stats["misses"] == 1
        assert stats["hit_rate_percent"] == 0.0

    def test_cache_statistics_mixed(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test cache statistics with hits and misses"""
        cache_instance.set(sample_resume, sample_job, sample_analysis_result)

        # 3 hits
        cache_instance.get(sample_resume, sample_job)
        cache_instance.get(sample_resume, sample_job)
        cache_instance.get(sample_resume, sample_job)

        # 2 misses
        cache_instance.get("Different resume", "Different job")
        cache_instance.get("Another resume", "Another job")

        stats = cache_instance.get_stats()
        assert stats["hits"] == 3
        assert stats["misses"] == 2
        assert stats["total_requests"] == 5
        assert stats["hit_rate_percent"] == 60.0


# ============================================================================
# Cache TTL and Expiration Tests
# ============================================================================

class TestCacheTTLExpiration:
    """Test TTL expiration functionality"""

    def test_cache_expiration(self, sample_resume, sample_job, sample_analysis_result):
        """Test that entries expire after TTL"""
        # Create cache with very short TTL (0.001 hours = 3.6 seconds)
        cache = AnalysisCache(max_size=10, ttl_hours=0.001, enable_stats=True)

        # Set entry
        cache.set(sample_resume, sample_job, sample_analysis_result)

        # Should exist immediately
        result = cache.get(sample_resume, sample_job)
        assert result is not None

        # Wait for expiration (4 seconds to be safe)
        time.sleep(4)

        # Should be expired now
        result = cache.get(sample_resume, sample_job)
        assert result is None

        # Check statistics
        stats = cache.get_stats()
        assert stats["expirations"] == 1

    def test_cache_entry_age(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test cache entry age tracking"""
        cache_instance.set(sample_resume, sample_job, sample_analysis_result)

        # Wait a bit
        time.sleep(0.5)

        entry_info = cache_instance.get_entry_info(sample_resume, sample_job)
        assert entry_info is not None
        assert entry_info["exists"] is True
        assert entry_info["age_seconds"] >= 0.5

    def test_cleanup_expired_entries(self, sample_analysis_result):
        """Test manual cleanup of expired entries"""
        cache = AnalysisCache(max_size=10, ttl_hours=0.001, enable_stats=True)

        # Add multiple entries
        cache.set("Resume1", "Job1", sample_analysis_result)
        cache.set("Resume2", "Job2", sample_analysis_result)
        cache.set("Resume3", "Job3", sample_analysis_result)

        # Wait for expiration
        time.sleep(4)

        # Cleanup
        removed = cache.cleanup_expired()
        assert removed == 3

        stats = cache.get_stats()
        assert stats["current_size"] == 0


# ============================================================================
# Cache LRU Eviction Tests
# ============================================================================

class TestCacheLRUEviction:
    """Test LRU eviction policy"""

    def test_lru_eviction(self, sample_analysis_result):
        """Test that oldest entries are evicted when cache is full"""
        cache = AnalysisCache(max_size=3, ttl_hours=24, enable_stats=True)

        # Fill cache to capacity
        cache.set("Resume1", "Job1", sample_analysis_result)
        cache.set("Resume2", "Job2", sample_analysis_result)
        cache.set("Resume3", "Job3", sample_analysis_result)

        assert cache.get_stats()["current_size"] == 3
        assert cache.get_stats()["evictions"] == 0

        # Add one more - should evict oldest (Resume1)
        cache.set("Resume4", "Job4", sample_analysis_result)

        stats = cache.get_stats()
        assert stats["current_size"] == 3
        assert stats["evictions"] == 1

        # Resume1 should be gone
        assert cache.get("Resume1", "Job1") is None
        # Others should still exist
        assert cache.get("Resume2", "Job2") is not None
        assert cache.get("Resume3", "Job3") is not None
        assert cache.get("Resume4", "Job4") is not None

    def test_lru_access_updates_order(self, sample_analysis_result):
        """Test that accessing entries updates LRU order"""
        cache = AnalysisCache(max_size=3, ttl_hours=24, enable_stats=True)

        # Fill cache
        cache.set("Resume1", "Job1", sample_analysis_result)
        cache.set("Resume2", "Job2", sample_analysis_result)
        cache.set("Resume3", "Job3", sample_analysis_result)

        # Access Resume1 (should move it to most recent)
        cache.get("Resume1", "Job1")

        # Add new entry - should evict Resume2 (oldest unreferenced)
        cache.set("Resume4", "Job4", sample_analysis_result)

        # Resume1 should still exist (was accessed)
        assert cache.get("Resume1", "Job1") is not None
        # Resume2 should be evicted
        assert cache.get("Resume2", "Job2") is None
        # Others should exist
        assert cache.get("Resume3", "Job3") is not None
        assert cache.get("Resume4", "Job4") is not None

    def test_access_count_tracking(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test that access count is tracked correctly"""
        cache_instance.set(sample_resume, sample_job, sample_analysis_result)

        # Access multiple times
        for _ in range(5):
            cache_instance.get(sample_resume, sample_job)

        entry_info = cache_instance.get_entry_info(sample_resume, sample_job)
        assert entry_info["access_count"] == 5


# ============================================================================
# Cache Clear and Remove Tests
# ============================================================================

class TestCacheClearRemove:
    """Test cache clear and remove operations"""

    def test_cache_clear(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test clearing all cache entries"""
        # Add entries
        cache_instance.set(sample_resume, sample_job, sample_analysis_result)
        cache_instance.set("Resume2", "Job2", sample_analysis_result)

        assert cache_instance.get_stats()["current_size"] == 2

        # Clear cache
        count = cache_instance.clear()
        assert count == 2
        assert cache_instance.get_stats()["current_size"] == 0

    def test_cache_remove_specific_entry(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test removing specific cache entry"""
        cache_instance.set(sample_resume, sample_job, sample_analysis_result)
        cache_instance.set("Resume2", "Job2", sample_analysis_result)

        # Remove one entry
        removed = cache_instance.remove(sample_resume, sample_job)
        assert removed is True

        # Entry should be gone
        assert cache_instance.get(sample_resume, sample_job) is None
        # Other entry should still exist
        assert cache_instance.get("Resume2", "Job2") is not None

    def test_cache_remove_nonexistent(self, cache_instance):
        """Test removing non-existent entry"""
        removed = cache_instance.remove("Non-existent", "Entry")
        assert removed is False


# ============================================================================
# Cache Statistics and Analytics Tests
# ============================================================================

class TestCacheStatistics:
    """Test cache statistics and analytics features"""

    def test_cost_savings_calculation(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test cost savings estimation"""
        cache_instance.set(sample_resume, sample_job, sample_analysis_result)

        # Simulate 10 cache hits
        for _ in range(10):
            cache_instance.get(sample_resume, sample_job)

        stats = cache_instance.get_stats()
        # 10 hits * $0.03 = $0.30 saved
        assert stats["estimated_cost_saved_usd"] >= 0.30

    def test_cache_utilization(self, sample_analysis_result):
        """Test cache utilization percentage"""
        cache = AnalysisCache(max_size=10, ttl_hours=24, enable_stats=True)

        # Add 5 entries (50% utilization)
        for i in range(5):
            cache.set(f"Resume{i}", f"Job{i}", sample_analysis_result)

        stats = cache.get_stats()
        assert stats["current_size"] == 5
        assert stats["utilization_percent"] == 50.0

    def test_top_entries_tracking(self, sample_analysis_result):
        """Test tracking of most accessed entries"""
        cache = AnalysisCache(max_size=10, ttl_hours=24, enable_stats=True)

        # Add entries with different access patterns
        cache.set("Resume1", "Job1", sample_analysis_result)
        cache.set("Resume2", "Job2", sample_analysis_result)
        cache.set("Resume3", "Job3", sample_analysis_result)

        # Access Resume2 most frequently
        for _ in range(5):
            cache.get("Resume2", "Job2")

        # Access Resume1 second most
        for _ in range(3):
            cache.get("Resume1", "Job1")

        # Access Resume3 least
        cache.get("Resume3", "Job3")

        top_entries = cache.get_top_entries(limit=3)

        assert len(top_entries) == 3
        assert top_entries[0]["access_count"] == 5  # Resume2
        assert top_entries[1]["access_count"] == 3  # Resume1
        assert top_entries[2]["access_count"] == 1  # Resume3


# ============================================================================
# Global Cache Instance Tests
# ============================================================================

class TestGlobalCacheInstance:
    """Test global cache singleton pattern"""

    def test_get_cache_singleton(self):
        """Test that get_cache returns singleton instance"""
        reset_cache()  # Reset first

        cache1 = get_cache(max_size=100, ttl_hours=24)
        cache2 = get_cache()  # Should return same instance

        assert cache1 is cache2

    def test_reset_cache(self):
        """Test cache reset functionality"""
        cache1 = get_cache()
        cache1.set("Test", "Test", {"result": "test"})

        reset_cache()

        cache2 = get_cache()
        # Should be new instance (not same object)
        # And should be empty
        assert cache2.get_stats()["current_size"] == 0


# ============================================================================
# Thread Safety Tests (Basic)
# ============================================================================

class TestThreadSafety:
    """Basic thread safety tests"""

    def test_concurrent_access(
        self,
        cache_instance,
        sample_resume,
        sample_job,
        sample_analysis_result
    ):
        """Test concurrent get/set operations (basic)"""
        import threading

        cache_instance.set(sample_resume, sample_job, sample_analysis_result)

        results = []

        def access_cache():
            result = cache_instance.get(sample_resume, sample_job)
            results.append(result)

        # Create multiple threads accessing same entry
        threads = [threading.Thread(target=access_cache) for _ in range(10)]

        for thread in threads:
            thread.start()

        for thread in threads:
            thread.join()

        # All threads should get the result
        assert len(results) == 10
        assert all(r is not None for r in results)
        assert all(r["score"] == sample_analysis_result["score"] for r in results)


# ============================================================================
# Integration Tests
# ============================================================================

class TestCacheIntegration:
    """Integration tests simulating real usage patterns"""

    def test_realistic_usage_pattern(self, sample_analysis_result):
        """Test realistic usage pattern with mixed operations"""
        cache = AnalysisCache(max_size=5, ttl_hours=24, enable_stats=True)

        # Simulate 20 analysis requests (mix of new and repeated)
        requests = [
            ("Resume_A", "Job_1"),  # New
            ("Resume_B", "Job_2"),  # New
            ("Resume_A", "Job_1"),  # Cache hit
            ("Resume_C", "Job_3"),  # New
            ("Resume_A", "Job_1"),  # Cache hit
            ("Resume_D", "Job_4"),  # New
            ("Resume_B", "Job_2"),  # Cache hit
            ("Resume_E", "Job_5"),  # New
            ("Resume_A", "Job_1"),  # Cache hit
            ("Resume_F", "Job_6"),  # New - triggers eviction
        ]

        hits = 0
        misses = 0

        for resume, job in requests:
            result = cache.get(resume, job)
            if result is None:
                # Cache miss - perform "analysis" and cache
                cache.set(resume, job, sample_analysis_result)
                misses += 1
            else:
                hits += 1

        stats = cache.get_stats()
        assert stats["hits"] == hits
        assert stats["misses"] == misses
        assert stats["evictions"] == 1  # One eviction when 6th entry added

        # Calculate expected hit rate
        expected_hit_rate = (hits / (hits + misses)) * 100
        assert stats["hit_rate_percent"] == pytest.approx(expected_hit_rate, rel=0.01)

    def test_memory_efficiency(self, sample_analysis_result):
        """Test that cache respects max_size limit"""
        cache = AnalysisCache(max_size=100, ttl_hours=24, enable_stats=True)

        # Add 150 entries (should never exceed 100)
        for i in range(150):
            cache.set(f"Resume{i}", f"Job{i}", sample_analysis_result)

        stats = cache.get_stats()
        assert stats["current_size"] == 100
        assert stats["evictions"] == 50
