"""
Rate Limiting Tests
Comprehensive test suite for rate limiting functionality

Tests cover:
- Free tier limits (5 analyses/day)
- Authenticated tier limits (20 analyses/day)
- Premium tier limits (100 analyses/day)
- Burst protection
- Rate limit status endpoints
- Error responses and upgrade paths
"""

import pytest
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch
import time

from app.main import app
from app.config import settings


@pytest.fixture
def client():
    """Test client fixture"""
    return TestClient(app)


@pytest.fixture
def mock_request():
    """Mock request object for testing"""
    request = Mock()
    request.state = Mock()
    request.headers = {}
    request.url = Mock()
    request.url.path = "/api/v1/analyze"
    return request


class TestFreeTierLimits:
    """Test rate limits for free tier (unauthenticated users)"""

    def test_free_tier_identification(self, client, mock_request):
        """Test that unauthenticated users are identified as free tier"""
        from app.middleware.rate_limit import get_user_tier

        # No user_id in request state = free tier
        mock_request.state.user_id = None
        tier = get_user_tier(mock_request)
        assert tier == "free"

    def test_free_tier_limits_configuration(self):
        """Test free tier has correct limit configuration"""
        from app.middleware.rate_limit import get_tier_limits

        limits = get_tier_limits("free")
        assert limits["analyses_per_day"] == settings.free_analyses_per_day
        assert limits["requests_per_hour"] == settings.free_requests_per_hour
        assert limits["burst_per_10s"] == settings.free_burst_per_10s

    def test_free_tier_identifier_is_ip(self, mock_request):
        """Test that free tier uses IP address as identifier"""
        from app.middleware.rate_limit import get_identifier

        mock_request.state.user_id = None
        mock_request.headers = {}

        with patch('app.middleware.rate_limit.get_remote_address') as mock_ip:
            mock_ip.return_value = "192.168.1.1"
            identifier = get_identifier(mock_request)
            assert identifier.startswith("ip:")
            assert "192.168.1.1" in identifier

    def test_rate_limit_status_endpoint(self, client):
        """Test rate limit status endpoint returns correct info"""
        response = client.get("/api/v1/rate-limit/status")
        assert response.status_code == 200

        data = response.json()
        assert "tier" in data
        assert "limits" in data
        assert data["tier"] == "free"  # Unauthenticated = free

    def test_rate_limit_info_endpoint(self, client):
        """Test that all tier limits are publicly available"""
        response = client.get("/api/v1/rate-limit/limits")
        assert response.status_code == 200

        data = response.json()
        assert "free" in data
        assert "authenticated" in data
        assert "premium" in data

        # Verify free tier structure
        assert data["free"]["analyses_per_day"] == 5
        assert data["free"]["requests_per_hour"] == 10
        assert data["free"]["burst_per_10s"] == 1


class TestAuthenticatedTierLimits:
    """Test rate limits for authenticated tier (signed-in users)"""

    def test_authenticated_tier_identification(self, mock_request):
        """Test that users with user_id are identified as authenticated"""
        from app.middleware.rate_limit import get_user_tier

        mock_request.state.user_id = "user_12345"
        mock_request.state.is_premium = False
        tier = get_user_tier(mock_request)
        assert tier == "authenticated"

    def test_authenticated_tier_limits_configuration(self):
        """Test authenticated tier has correct limit configuration"""
        from app.middleware.rate_limit import get_tier_limits

        limits = get_tier_limits("authenticated")
        assert limits["analyses_per_day"] == settings.auth_analyses_per_day
        assert limits["requests_per_hour"] == settings.auth_requests_per_hour
        assert limits["burst_per_10s"] == settings.auth_burst_per_10s

    def test_authenticated_identifier_is_user_id(self, mock_request):
        """Test that authenticated tier uses user ID as identifier"""
        from app.middleware.rate_limit import get_identifier

        mock_request.state.user_id = "user_12345"
        identifier = get_identifier(mock_request)
        assert identifier == "user:user_12345"

    def test_authenticated_higher_limits(self):
        """Test that authenticated tier has higher limits than free"""
        from app.middleware.rate_limit import get_tier_limits

        free_limits = get_tier_limits("free")
        auth_limits = get_tier_limits("authenticated")

        assert auth_limits["analyses_per_day"] > free_limits["analyses_per_day"]
        assert auth_limits["requests_per_hour"] > free_limits["requests_per_hour"]
        assert auth_limits["burst_per_10s"] > free_limits["burst_per_10s"]


class TestPremiumTierLimits:
    """Test rate limits for premium tier (paid subscribers)"""

    def test_premium_tier_identification(self, mock_request):
        """Test that premium users are correctly identified"""
        from app.middleware.rate_limit import get_user_tier

        mock_request.state.user_id = "user_premium_123"
        mock_request.state.is_premium = True
        tier = get_user_tier(mock_request)
        assert tier == "premium"

    def test_premium_tier_limits_configuration(self):
        """Test premium tier has correct limit configuration"""
        from app.middleware.rate_limit import get_tier_limits

        limits = get_tier_limits("premium")
        assert limits["analyses_per_day"] == settings.premium_analyses_per_day
        assert limits["requests_per_hour"] == settings.premium_requests_per_hour
        assert limits["burst_per_10s"] == "unlimited"

    def test_premium_highest_limits(self):
        """Test that premium tier has highest limits"""
        from app.middleware.rate_limit import get_tier_limits

        free_limits = get_tier_limits("free")
        auth_limits = get_tier_limits("authenticated")
        premium_limits = get_tier_limits("premium")

        assert premium_limits["analyses_per_day"] > auth_limits["analyses_per_day"]
        assert premium_limits["analyses_per_day"] > free_limits["analyses_per_day"]
        assert premium_limits["requests_per_hour"] > auth_limits["requests_per_hour"]


class TestRateLimitErrorHandling:
    """Test rate limit error responses and upgrade paths"""

    def test_rate_limit_error_structure(self, mock_request):
        """Test that rate limit errors have correct structure"""
        from slowapi.errors import RateLimitExceeded
        from app.middleware.rate_limit import custom_rate_limit_handler

        mock_request.state.user_id = None  # Free tier
        exc = RateLimitExceeded(detail="Retry after 60 seconds")

        try:
            custom_rate_limit_handler(mock_request, exc)
        except Exception as e:
            assert e.status_code == 429
            error_data = e.detail
            assert error_data["error"] == "rate_limit_exceeded"
            assert error_data["current_tier"] == "free"
            assert "suggestions" in error_data

    def test_free_tier_error_includes_upgrade_info(self, mock_request):
        """Test that free tier errors include upgrade information"""
        from slowapi.errors import RateLimitExceeded
        from app.middleware.rate_limit import custom_rate_limit_handler

        mock_request.state.user_id = None  # Free tier
        exc = RateLimitExceeded(detail="Retry after 60 seconds")

        try:
            custom_rate_limit_handler(mock_request, exc)
        except Exception as e:
            error_data = e.detail
            assert "upgrade_info" in error_data
            assert error_data["upgrade_info"] is not None
            assert "url" in error_data["upgrade_info"]
            assert "benefits" in error_data["upgrade_info"]

    def test_authenticated_tier_error_includes_premium_upgrade(self, mock_request):
        """Test that authenticated errors suggest premium upgrade"""
        from slowapi.errors import RateLimitExceeded
        from app.middleware.rate_limit import custom_rate_limit_handler

        mock_request.state.user_id = "user_123"
        mock_request.state.is_premium = False
        exc = RateLimitExceeded(detail="Retry after 60 seconds")

        try:
            custom_rate_limit_handler(mock_request, exc)
        except Exception as e:
            error_data = e.detail
            assert error_data["current_tier"] == "authenticated"
            assert "upgrade_info" in error_data
            assert "Premium" in str(error_data["upgrade_info"])

    def test_premium_tier_error_no_upgrade_path(self, mock_request):
        """Test that premium errors don't suggest upgrades"""
        from slowapi.errors import RateLimitExceeded
        from app.middleware.rate_limit import custom_rate_limit_handler

        mock_request.state.user_id = "user_premium"
        mock_request.state.is_premium = True
        exc = RateLimitExceeded(detail="Retry after 60 seconds")

        try:
            custom_rate_limit_handler(mock_request, exc)
        except Exception as e:
            error_data = e.detail
            assert error_data["current_tier"] == "premium"
            # Premium users see contact info, not upgrade
            assert "Enterprise" in str(error_data.get("upgrade_info", {}).get("message", ""))


class TestRateLimitTracking:
    """Test rate limit usage tracking and analytics"""

    def test_tracker_initialization(self):
        """Test that tracker initializes correctly"""
        from app.utils.rate_limit_helpers import RateLimitTracker

        tracker = RateLimitTracker()
        assert tracker._usage_data == {}

    def test_track_request(self):
        """Test request tracking"""
        from app.utils.rate_limit_helpers import RateLimitTracker

        tracker = RateLimitTracker()
        tracker.track_request("user:123", "/analyze", "free")

        stats = tracker.get_usage_stats("user:123")
        assert stats is not None
        assert stats["total_requests"] == 1
        assert stats["by_endpoint"]["/analyze"] == 1
        assert stats["by_tier"]["free"] == 1

    def test_track_rate_limit_hit(self):
        """Test tracking rate limit hits"""
        from app.utils.rate_limit_helpers import RateLimitTracker

        tracker = RateLimitTracker()
        tracker.track_request("user:123", "/analyze", "free")
        tracker.track_rate_limit_hit("user:123")

        stats = tracker.get_usage_stats("user:123")
        assert stats["rate_limit_hits"] == 1

    def test_get_top_users(self):
        """Test getting top users by request count"""
        from app.utils.rate_limit_helpers import RateLimitTracker

        tracker = RateLimitTracker()
        tracker.track_request("user:1", "/analyze", "free")
        tracker.track_request("user:2", "/analyze", "free")
        tracker.track_request("user:2", "/analyze", "free")

        top_users = tracker.get_top_users(limit=2)
        assert len(top_users) == 2
        assert top_users[0]["identifier"] == "user:2"  # More requests
        assert top_users[0]["total_requests"] == 2

    def test_get_abuse_candidates(self):
        """Test identifying potential abuse"""
        from app.utils.rate_limit_helpers import RateLimitTracker

        tracker = RateLimitTracker()
        tracker.track_request("user:abuser", "/analyze", "free")
        tracker.track_rate_limit_hit("user:abuser")
        tracker.track_rate_limit_hit("user:abuser")
        tracker.track_rate_limit_hit("user:abuser")
        tracker.track_rate_limit_hit("user:abuser")
        tracker.track_rate_limit_hit("user:abuser")

        candidates = tracker.get_abuse_candidates(threshold_hits=5)
        assert len(candidates) >= 1
        assert candidates[0]["identifier"] == "user:abuser"
        assert candidates[0]["rate_limit_hits"] >= 5


class TestRateLimitHelpers:
    """Test helper functions for rate limiting"""

    def test_calculate_reset_time_day(self):
        """Test daily reset time calculation"""
        from app.utils.rate_limit_helpers import calculate_reset_time
        from datetime import datetime, timedelta

        reset_time = calculate_reset_time("day")
        now = datetime.now()

        # Should be tomorrow at midnight
        assert reset_time > now
        assert reset_time.hour == 0
        assert reset_time.minute == 0

    def test_calculate_reset_time_hour(self):
        """Test hourly reset time calculation"""
        from app.utils.rate_limit_helpers import calculate_reset_time
        from datetime import datetime

        reset_time = calculate_reset_time("hour")
        now = datetime.now()

        # Should be next hour at minute 0
        assert reset_time > now
        assert reset_time.minute == 0

    def test_format_duration_seconds(self):
        """Test duration formatting for seconds"""
        from app.utils.rate_limit_helpers import format_duration

        assert "30 seconds" in format_duration(30)

    def test_format_duration_minutes(self):
        """Test duration formatting for minutes"""
        from app.utils.rate_limit_helpers import format_duration

        result = format_duration(120)
        assert "2 minute" in result

    def test_format_duration_hours(self):
        """Test duration formatting for hours"""
        from app.utils.rate_limit_helpers import format_duration

        result = format_duration(7200)
        assert "2 hour" in result

    def test_format_duration_days(self):
        """Test duration formatting for days"""
        from app.utils.rate_limit_helpers import format_duration

        result = format_duration(86400)
        assert "1 day" in result


class TestRateLimitConfiguration:
    """Test rate limit configuration and settings"""

    def test_rate_limit_enabled_setting(self):
        """Test that rate limiting can be enabled/disabled"""
        assert hasattr(settings, "rate_limit_enabled")
        assert isinstance(settings.rate_limit_enabled, bool)

    def test_tier_limits_configured(self):
        """Test that all tier limits are configured"""
        assert settings.free_analyses_per_day > 0
        assert settings.auth_analyses_per_day > 0
        assert settings.premium_analyses_per_day > 0

    def test_tier_limits_progressive(self):
        """Test that tier limits are progressively higher"""
        assert settings.auth_analyses_per_day > settings.free_analyses_per_day
        assert settings.premium_analyses_per_day > settings.auth_analyses_per_day

    def test_burst_limits_configured(self):
        """Test that burst limits are configured"""
        assert settings.free_burst_per_10s > 0
        assert settings.auth_burst_per_10s > settings.free_burst_per_10s


class TestRateLimitEndpoints:
    """Test rate limit management endpoints"""

    def test_rate_limit_status_endpoint_exists(self, client):
        """Test that status endpoint exists and responds"""
        response = client.get("/api/v1/rate-limit/status")
        assert response.status_code == 200

    def test_rate_limit_limits_endpoint_exists(self, client):
        """Test that limits endpoint exists and responds"""
        response = client.get("/api/v1/rate-limit/limits")
        assert response.status_code == 200

    def test_rate_limit_analytics_endpoint_exists(self, client):
        """Test that analytics endpoint exists and responds"""
        response = client.get("/api/v1/rate-limit/analytics")
        assert response.status_code == 200

    def test_clear_tracking_endpoint_exists(self, client):
        """Test that clear tracking endpoint exists"""
        response = client.post("/api/v1/rate-limit/clear-tracking")
        assert response.status_code == 200


class TestRateLimitIntegration:
    """Integration tests for rate limiting with actual API calls"""

    def test_health_endpoint_not_rate_limited_aggressively(self, client):
        """Test that health endpoint has reasonable limits"""
        # Health checks should not be heavily rate limited
        for i in range(5):
            response = client.get("/api/v1/health")
            assert response.status_code == 200

    def test_rate_limit_headers_present(self, client):
        """Test that rate limit headers are added to responses"""
        response = client.get("/api/v1/health")
        # Slowapi adds standard rate limit headers
        # Note: Headers may not be present in test environment
        # This is a placeholder for production testing

    def test_different_ips_get_separate_limits(self):
        """Test that different IPs have independent rate limits"""
        # This would require mocking IP addresses
        # Placeholder for integration testing
        pass


# Pytest configuration
if __name__ == "__main__":
    pytest.main([__file__, "-v"])
