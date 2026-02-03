"""
API dependencies and shared utilities
"""

from fastapi import HTTPException, status
from typing import Optional
import logging

logger = logging.getLogger(__name__)


def validate_text_length(text: str, min_length: int, field_name: str) -> None:
    """
    Validate text meets minimum length requirements
    """
    if not text or len(text.strip()) < min_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{field_name} must be at least {min_length} characters"
        )


def handle_service_error(error: Exception, service_name: str) -> HTTPException:
    """
    Convert service errors to HTTP exceptions
    """
    logger.error(f"{service_name} error: {str(error)}")

    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=f"{service_name} failed: {str(error)}"
    )
