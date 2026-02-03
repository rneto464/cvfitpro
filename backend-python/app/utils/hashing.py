"""
Content hashing utilities for cache key generation
Provides consistent, collision-resistant hashing for resume+job combinations
"""

import hashlib
import json
from typing import Dict, Any
import re


def normalize_content(text: str) -> str:
    """
    Normalize text content for consistent hashing.

    - Converts to lowercase
    - Removes extra whitespace
    - Strips leading/trailing whitespace
    - Removes special characters that don't affect semantic meaning

    Args:
        text: Raw text content

    Returns:
        Normalized text string
    """
    if not text:
        return ""

    # Convert to lowercase
    normalized = text.lower()

    # Replace multiple whitespaces with single space
    normalized = re.sub(r'\s+', ' ', normalized)

    # Strip leading/trailing whitespace
    normalized = normalized.strip()

    return normalized


def generate_cache_key(resume_text: str, job_description: str, **kwargs) -> str:
    """
    Generate a unique, deterministic cache key from resume and job description.

    Uses SHA256 hash for:
    - Deterministic output (same input always produces same key)
    - Collision resistance (virtually impossible to have same key for different inputs)
    - Fixed length (64 chars hex) regardless of input size

    Args:
        resume_text: Resume content
        job_description: Job description content
        **kwargs: Optional additional parameters to include in cache key

    Returns:
        64-character hexadecimal hash string

    Example:
        >>> key = generate_cache_key("Python Developer", "Looking for Python dev")
        >>> len(key)
        64
        >>> key == generate_cache_key("Python Developer", "Looking for Python dev")
        True
    """
    # Normalize both texts
    resume_norm = normalize_content(resume_text)
    job_norm = normalize_content(job_description)

    # Combine with separator
    combined = f"{resume_norm}||{job_norm}"

    # Include additional kwargs if provided (for future extensibility)
    if kwargs:
        # Sort keys for deterministic ordering
        sorted_kwargs = json.dumps(kwargs, sort_keys=True)
        combined = f"{combined}||{sorted_kwargs}"

    # Generate SHA256 hash
    hash_obj = hashlib.sha256(combined.encode('utf-8'))
    cache_key = hash_obj.hexdigest()

    return cache_key


def generate_similarity_hash(text: str, threshold: float = 0.9) -> str:
    """
    Generate a fuzzy similarity hash for near-duplicate detection.

    This is a future enhancement placeholder. In MVP, we use exact matching.
    For production, this could implement:
    - MinHash for Jaccard similarity
    - Locality-Sensitive Hashing (LSH)
    - Simhash for near-duplicate detection

    Args:
        text: Text content
        threshold: Similarity threshold (0.0-1.0)

    Returns:
        Similarity hash string

    Note:
        Currently returns same as generate_cache_key (exact match only).
        Future enhancement: implement fuzzy matching.
    """
    # MVP: Just normalize and hash exactly
    # TODO: Implement fuzzy hashing for ~90% similarity detection
    normalized = normalize_content(text)
    return hashlib.sha256(normalized.encode('utf-8')).hexdigest()


def calculate_content_fingerprint(resume_text: str, job_description: str) -> Dict[str, Any]:
    """
    Calculate content fingerprint with metadata for cache analytics.

    Returns detailed information about the content being cached:
    - Hash key
    - Content lengths
    - Approximate token counts (for cost estimation)
    - Content type indicators

    Args:
        resume_text: Resume content
        job_description: Job description content

    Returns:
        Dictionary with fingerprint metadata
    """
    cache_key = generate_cache_key(resume_text, job_description)

    # Calculate approximate token counts (rough estimate: 1 token ≈ 4 chars)
    resume_tokens = len(resume_text) // 4
    job_tokens = len(job_description) // 4
    total_tokens = resume_tokens + job_tokens

    return {
        "cache_key": cache_key,
        "resume_length": len(resume_text),
        "job_description_length": len(job_description),
        "estimated_tokens": total_tokens,
        "resume_tokens": resume_tokens,
        "job_tokens": job_tokens,
        # Rough cost estimate: $3 per million tokens for Claude 3.5 Sonnet
        "estimated_cost_usd": round((total_tokens / 1_000_000) * 3, 4)
    }
