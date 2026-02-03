"""
Application configuration management - MVP Lightweight Version
Loads environment variables and provides centralized config
"""

from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    """Application settings with environment variable support (MVP version)"""

    # API Configuration
    api_version: str = "1.0.0-mvp"
    log_level: str = "INFO"

    # AI Provider Configuration (Primary for MVP)
    anthropic_api_key: str = ""
    openai_api_key: str = ""
    ai_provider: str = "anthropic"  # anthropic or openai

    # CORS Configuration
    cors_origins: str = "http://localhost:3000"

    # Performance Settings
    max_workers: int = 2
    request_timeout: int = 30

    # Cache Configuration
    cache_enabled: bool = True
    cache_max_size: int = 1000
    cache_ttl_hours: int = 24
    cache_enable_stats: bool = True

    # Rate Limiting Configuration
    rate_limit_enabled: bool = True
    rate_limit_bypass_key: str = ""  # Secret key for bypassing in dev (leave empty in prod)

    # Free tier limits (IP-based, unauthenticated users)
    free_analyses_per_day: int = 5
    free_requests_per_hour: int = 10
    free_burst_per_10s: int = 1

    # Authenticated tier limits (User-based, signed-in users)
    auth_analyses_per_day: int = 20
    auth_requests_per_hour: int = 50
    auth_burst_per_10s: int = 5

    # Premium tier limits (User-based, paid subscribers)
    premium_analyses_per_day: int = 100
    premium_requests_per_hour: int = 200
    premium_burst_per_10s: int = 999  # Effectively unlimited

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False
    )

    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins into a list"""
        return [origin.strip() for origin in self.cors_origins.split(",")]


# Global settings instance
settings = Settings()
