"""
API Routes
Endpoints for resume analysis
"""

from fastapi import APIRouter, HTTPException, status, Request
from typing import Dict
import logging
from datetime import datetime

from ..models import (
    AnalyzeRequest,
    AnalyzeResponse,
    KeywordExtractRequest,
    ExtractKeywordsResponse,
    HealthResponse,
    RateLimitStatus,
    RateLimitInfo,
    TierLimits
)
from ..services.nlp_service import nlp_service
from ..services.keyword_service import keyword_service
from ..services.similarity_service import similarity_service
from ..services.ai_service import ai_service
from ..services.scoring_service import scoring_service
from ..services.pii_service import pii_service
from ..services.cache_service import get_cache
from ..utils.language_detection import detect_languages
from ..utils.text_processing import (
    normalize_text,
    extract_metrics,
    extract_action_verbs,
    extract_years_of_experience,
    detect_sections,
    has_contact_info
)
from ..utils.hashing import calculate_content_fingerprint
from ..config import settings

logger = logging.getLogger(__name__)

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    Health check endpoint (MVP version)
    Returns service status
    """
    models_loaded = {
        "nlp_service": True,  # Lightweight regex-based
        "tfidf_similarity": True,  # TF-IDF based
        "keyword_extraction": True,  # TF-IDF based
        "pii_detection": True,  # Regex-based
        "ai_service": settings.anthropic_api_key != "" or settings.openai_api_key != ""
    }

    return {
        "status": "saudável",
        "versao": settings.api_version,
        "servicos_carregados": models_loaded
    }


@router.post("/analyze", response_model=AnalyzeResponse)
async def analyze_resume(analysis_request: AnalyzeRequest, request: Request):
    """
    Analyze resume against job description (with intelligent caching and rate limiting)

    Performs comprehensive NLP and AI-powered analysis including:
    - Language detection
    - PII removal
    - Semantic similarity
    - Keyword extraction and matching
    - Entity extraction (skills, companies, roles)
    - Experience analysis
    - Format quality assessment
    - AI-generated insights

    Rate Limits (per tier):
    - Free: 5 analyses/day, 10 requests/hour, 1 per 10s burst
    - Authenticated: 20 analyses/day, 50 requests/hour, 5 per 10s burst
    - Premium: 100 analyses/day, 200 requests/hour, unlimited burst

    Caching:
    - Identical resume+job combinations return cached results
    - Cache TTL: 24 hours (configurable)
    - Cached responses include metadata (_cached, _cache_age_seconds)
    """
    try:
        # Apply rate limiting
        from ..middleware.rate_limit import get_user_tier, get_identifier
        from ..utils.rate_limit_helpers import get_tracker

        if settings.rate_limit_enabled:
            tier = get_user_tier(request)
            identifier = get_identifier(request)
            tracker = get_tracker()
            tracker.track_request(identifier, "/analyze", tier)

            # Get limiter from app state
            limiter = request.app.state.limiter

            # Apply tier-specific rate limits
            from ..middleware.rate_limit import get_tier_limits
            limits = get_tier_limits(tier)

            # Daily limit for analyses
            daily_limit = f"{limits['analyses_per_day']}/day"
            limiter.limit(daily_limit, key_func=lambda: f"analyze:{identifier}")(lambda: None)()

            # Hourly general limit
            hourly_limit = f"{limits['requests_per_hour']}/hour"
            limiter.limit(hourly_limit, key_func=lambda: identifier)(lambda: None)()

            # Burst protection
            burst = limits['burst_per_10s']
            if burst != "unlimited":
                burst_limit = f"{burst}/10seconds"
                limiter.limit(burst_limit, key_func=lambda: identifier)(lambda: None)()

        # Try cache first if enabled
        if settings.cache_enabled:
            cache = get_cache()
            cached_result = cache.get(analysis_request.resume_text, analysis_request.job_description)

            if cached_result is not None:
                # Calculate cache age
                cache_age = (
                    (datetime.now() - cached_result.get("_cached_at", datetime.now())).total_seconds()
                    if "_cached_at" in cached_result
                    else 0
                )

                # Add cache metadata
                cached_result["_cached"] = True
                cached_result["_cache_age_seconds"] = round(cache_age, 2)

                logger.info(
                    f"Cache hit - returning cached result "
                    f"(age: {cache_age:.1f}s)"
                )

                return cached_result

        logger.info("Starting resume analysis (cache miss or disabled)")

        # Step 1: Detect languages
        lang_info = detect_languages(analysis_request.resume_text, analysis_request.job_description)
        resume_lang = lang_info["resume"]
        job_lang = lang_info["job"]
        languages_match = lang_info["match"]

        logger.info(f"Detected languages - Resume: {resume_lang}, Job: {job_lang}")

        # Step 2: Check for sensitive PII (warn if present)
        if pii_service.has_sensitive_pii(analysis_request.resume_text, resume_lang):
            logger.warning("Sensitive PII detected in resume")

        # Step 3: Normalize text
        resume_clean = normalize_text(analysis_request.resume_text)
        job_clean = normalize_text(analysis_request.job_description)

        # Step 4: Calculate semantic similarity
        logger.info("Calculating semantic similarity")
        similarity_score = similarity_service.calculate_similarity(
            resume_clean,
            job_clean
        )

        # Step 5: Extract keywords using RAKE
        logger.info("Extracting keywords")
        resume_keywords = keyword_service.extract_keywords(resume_clean, resume_lang)
        job_keywords = keyword_service.extract_keywords(job_clean, job_lang)

        # Step 6: Match keywords
        logger.info("Matching keywords")
        keyword_matches = keyword_service.match_keywords(
            resume_keywords,
            job_keywords
        )

        # Calculate match rate
        total_job_keywords = len([kw for kw in job_keywords if kw["importance"] in ["high", "medium"]])
        total_matches = len([kw for kw in keyword_matches["matched"] if kw["importance"] in ["high", "medium"]])
        match_rate = total_matches / total_job_keywords if total_job_keywords > 0 else 0

        # Step 7: Find semantic matches and gaps
        logger.info("Analyzing semantic gaps")
        job_terms = [kw["term"] for kw in job_keywords[:30]]
        resume_terms = [kw["term"] for kw in resume_keywords[:30]]

        semantic_matches = similarity_service.find_semantic_matches(
            resume_clean,
            job_terms[:20],
            threshold=0.6
        )

        semantic_gaps = similarity_service.find_semantic_gaps(
            resume_clean,
            job_clean,
            resume_terms,
            job_terms
        )

        # Step 8: Extract entities using spaCy NER
        logger.info("Extracting entities")
        entities = nlp_service.extract_entities(resume_clean, resume_lang)

        # Step 9: Analyze experience quality
        logger.info("Analyzing experience")
        years_mentioned = extract_years_of_experience(analysis_request.resume_text)
        action_verbs = extract_action_verbs(analysis_request.resume_text)
        metrics = extract_metrics(analysis_request.resume_text)

        # Assess timeline quality
        sections = detect_sections(analysis_request.resume_text)
        contact = has_contact_info(analysis_request.resume_text)

        timeline_quality = "excelente" if years_mentioned >= 5 and len(action_verbs) >= 5 else \
                          "bom" if years_mentioned >= 3 else \
                          "regular" if years_mentioned >= 1 else "ótimo"

        experience_analysis = {
            "years_mentioned": years_mentioned if years_mentioned > 0 else None,
            "action_verbs": action_verbs[:10],
            "metrics": metrics[:10],
            "timeline_quality": timeline_quality
        }

        # Step 10: Calculate score
        logger.info("Calculating score")
        score_result = scoring_service.calculate_score(
            similarity_score,
            match_rate,
            keyword_matches["matched"],
            analysis_request.resume_text,
            languages_match
        )

        # Step 11: Generate AI insights
        logger.info("Generating AI insights")
        try:
            ai_insights = ai_service.generate_insights(
                resume_clean,
                job_clean,
                similarity_score,
                keyword_matches["matched"],
                keyword_matches["missing"],
                entities
            )
        except Exception as e:
            logger.error(f"AI insights generation failed: {e}")
            # Use fallback
            ai_insights = {
                "strengths": ["Resume shows relevant experience"],
                "weaknesses": ["Some optimization opportunities exist"],
                "recommendations": [
                    "Tailor resume to match job description keywords",
                    "Add quantifiable achievements",
                    "Use action verbs to describe responsibilities"
                ],
                "missing_keywords_explanation": "Review the missing keywords and incorporate relevant ones based on your experience."
            }

        # Step 12: Identify format issues
        logger.info("Identifying format issues")
        format_issues = []

        if not sections["experience"]:
            format_issues.append("Missing 'EXPERIENCE' section header")
        if not sections["education"]:
            format_issues.append("Missing 'EDUCATION' section header")
        if not sections["skills"]:
            format_issues.append("Missing 'SKILLS' section header")
        if not contact["email"]:
            format_issues.append("Email address not found")
        if not contact["phone"]:
            format_issues.append("Phone number not found")
        if len(action_verbs) < 3:
            format_issues.append("Use more action verbs (developed, implemented, managed)")
        if len(metrics) == 0:
            format_issues.append("Add quantifiable metrics (%, numbers, values)")

        # Step 13: Build response
        logger.info("Building response")

        # Add context to missing keywords
        for missing_kw in keyword_matches["missing"]:
            missing_kw["context"] = f"Required for role - appears {job_keywords[0].get('count', 1)} times in job description"

        response = {
            "score": score_result["score"],
            "score_breakdown": score_result["score_breakdown"],
            "interpretation": score_result["interpretation"],
            "languages": {
                "resume": resume_lang,
                "job": job_lang,
                "match": languages_match
            },
            "keywords": keyword_matches,
            "semantic_analysis": {
                "similarity_score": round(similarity_score, 3),
                "top_matches": [m["keyword"] for m in semantic_matches[:10]],
                "semantic_gaps": semantic_gaps
            },
            "entities": entities,
            "experience_analysis": experience_analysis,
            "ai_insights": ai_insights,
            "format_issues": format_issues,
            "_cached": False,
            "_cached_at": datetime.now()
        }

        # Cache the result if caching is enabled
        if settings.cache_enabled:
            cache = get_cache()
            cache.set(analysis_request.resume_text, analysis_request.job_description, response)
            logger.info("Result cached successfully")

        logger.info(f"Analysis complete - Score: {score_result['score']}")
        return response

    except Exception as e:
        logger.error(f"Analysis failed: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis failed: {str(e)}"
        )


@router.post("/extract-keywords", response_model=ExtractKeywordsResponse)
async def extract_keywords(request: KeywordExtractRequest):
    """
    Extract keywords from text using RAKE algorithm

    Useful for understanding what keywords ATS systems might extract
    """
    try:
        from ..utils.language_detection import detect_language

        # Detect language
        language = detect_language(request.text) or 'en'

        # Extract keywords
        keywords = keyword_service.extract_keywords(
            request.text,
            language,
            top_n=30
        )

        return {
            "keywords": keywords
        }

    except Exception as e:
        logger.error(f"Keyword extraction failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Keyword extraction failed: {str(e)}"
        )


# ============================================================================
# Cache Management Endpoints
# ============================================================================

@router.get("/cache/stats")
async def get_cache_statistics():
    """
    Get cache performance statistics and metrics.

    Returns detailed information about:
    - Hit/miss rates
    - Cache utilization
    - Cost savings estimates
    - Configuration settings

    Useful for:
    - Performance monitoring
    - Cost analysis
    - Capacity planning
    """
    if not settings.cache_enabled:
        return {
            "status": "disabled",
            "message": "Cache is disabled in configuration"
        }

    try:
        cache = get_cache()
        stats = cache.get_stats()

        return {
            "status": "ok",
            "cache": stats,
            "cost_analysis": {
                "estimated_api_calls_saved": stats["hits"],
                "estimated_cost_saved_usd": stats["estimated_cost_saved_usd"],
                "avg_cost_per_call_usd": 0.03
            },
            "performance": {
                "hit_rate_percent": stats["hit_rate_percent"],
                "total_requests": stats["total_requests"],
                "cache_efficiency": "excellent" if stats["hit_rate_percent"] >= 60 else
                                   "good" if stats["hit_rate_percent"] >= 40 else
                                   "fair" if stats["hit_rate_percent"] >= 20 else
                                   "poor"
            }
        }

    except Exception as e:
        logger.error(f"Error getting cache stats: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get cache statistics: {str(e)}"
        )


@router.get("/cache/entries/top")
async def get_top_cache_entries(limit: int = 10):
    """
    Get top N most frequently accessed cache entries.

    Query parameters:
    - limit: Maximum number of entries to return (default: 10, max: 100)

    Useful for understanding cache usage patterns and identifying
    frequently analyzed resume+job combinations.
    """
    if not settings.cache_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cache is disabled"
        )

    # Validate limit
    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Limit must be between 1 and 100"
        )

    try:
        cache = get_cache()
        top_entries = cache.get_top_entries(limit=limit)

        return {
            "status": "ok",
            "count": len(top_entries),
            "entries": top_entries
        }

    except Exception as e:
        logger.error(f"Error getting top cache entries: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get top cache entries: {str(e)}"
        )


@router.post("/cache/clear")
async def clear_cache():
    """
    Clear all cached entries.

    WARNING: This operation:
    - Removes all cached analysis results
    - Cannot be undone
    - Resets hit/miss statistics
    - Should be used sparingly (administrative operation)

    Use cases:
    - Testing/development
    - After configuration changes
    - Memory pressure mitigation
    - Data privacy compliance
    """
    if not settings.cache_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cache is disabled"
        )

    try:
        cache = get_cache()
        entries_cleared = cache.clear()

        logger.warning(f"Cache manually cleared - {entries_cleared} entries removed")

        return {
            "status": "ok",
            "message": f"Cache cleared successfully",
            "entries_removed": entries_cleared
        }

    except Exception as e:
        logger.error(f"Error clearing cache: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to clear cache: {str(e)}"
        )


@router.post("/cache/cleanup")
async def cleanup_expired_entries():
    """
    Manually cleanup expired cache entries.

    This endpoint triggers immediate removal of all expired entries,
    freeing up memory without waiting for lazy expiration on access.

    Normally, expired entries are removed lazily when accessed.
    Use this endpoint to proactively clean up memory.

    Returns:
    - Number of expired entries removed
    """
    if not settings.cache_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cache is disabled"
        )

    try:
        cache = get_cache()
        removed_count = cache.cleanup_expired()

        return {
            "status": "ok",
            "message": "Expired entries cleaned up",
            "entries_removed": removed_count
        }

    except Exception as e:
        logger.error(f"Error cleaning up cache: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to cleanup cache: {str(e)}"
        )


# ============================================================================
# Rate Limiting Endpoints
# ============================================================================

@router.get("/rate-limit/status", response_model=RateLimitStatus)
async def get_rate_limit_status(request: Request):
    """
    Get current rate limit status for the requesting user.

    Returns:
    - Current tier (free, authenticated, premium)
    - Identifier type (ip, key, user)
    - Rate limits for current tier
    - Usage information (requires Redis for accurate tracking)
    - Upgrade availability

    Use this endpoint to display quota information in UI or
    to proactively check limits before making expensive requests.
    """
    try:
        from ..middleware.rate_limit import get_user_tier, get_identifier, get_tier_limits

        tier = get_user_tier(request)
        identifier = get_identifier(request)
        identifier_type = identifier.split(":")[0]
        limits = get_tier_limits(tier)

        # Convert to TierLimits model
        tier_limits = TierLimits(
            analyses_per_day=limits["analyses_per_day"],
            requests_per_hour=limits["requests_per_hour"],
            burst_per_10s=limits["burst_per_10s"],
            description=limits["description"]
        )

        # Get usage data (limited without Redis)
        from ..utils.rate_limit_helpers import get_tracker
        tracker = get_tracker()
        usage_stats = tracker.get_usage_stats(identifier)

        usage = {
            "total_requests": usage_stats["total_requests"] if usage_stats else 0,
            "rate_limit_hits": usage_stats["rate_limit_hits"] if usage_stats else 0,
            "note": "Real-time quota requires Redis storage"
        }

        return RateLimitStatus(
            tier=tier,
            identifier_type=identifier_type,
            limits=tier_limits,
            usage=usage,
            upgrade_available=(tier != "premium")
        )

    except Exception as e:
        logger.error(f"Error getting rate limit status: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get rate limit status: {str(e)}"
        )


@router.get("/rate-limit/limits", response_model=RateLimitInfo)
async def get_all_rate_limits():
    """
    Get rate limits for all tiers (public information).

    Returns complete rate limit configuration for:
    - Free tier (unauthenticated, IP-based)
    - Authenticated tier (signed-in users)
    - Premium tier (paid subscribers)

    Use this endpoint to:
    - Display pricing/limits comparison
    - Show upgrade benefits
    - Inform users about available tiers
    """
    try:
        from ..middleware.rate_limit import get_tier_limits

        free_limits = get_tier_limits("free")
        auth_limits = get_tier_limits("authenticated")
        premium_limits = get_tier_limits("premium")

        return RateLimitInfo(
            free=TierLimits(**free_limits),
            authenticated=TierLimits(**auth_limits),
            premium=TierLimits(**premium_limits),
            note="Limits reset daily at midnight UTC. Upgrade for higher limits."
        )

    except Exception as e:
        logger.error(f"Error getting rate limits: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get rate limits: {str(e)}"
        )


@router.get("/rate-limit/analytics")
async def get_rate_limit_analytics():
    """
    Get rate limiting analytics and monitoring data.

    Returns:
    - Top users by request count
    - Potential abuse candidates
    - System-wide statistics

    Administrative endpoint for monitoring abuse patterns
    and system health. Consider adding authentication in production.
    """
    try:
        from ..utils.rate_limit_helpers import get_rate_limit_summary

        summary = get_rate_limit_summary()

        return {
            "status": "ok",
            "analytics": summary,
            "note": "Consider adding authentication for this endpoint in production"
        }

    except Exception as e:
        logger.error(f"Error getting rate limit analytics: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to get analytics: {str(e)}"
        )


@router.post("/rate-limit/clear-tracking")
async def clear_rate_limit_tracking():
    """
    Clear rate limit tracking data (administrative operation).

    WARNING: This operation:
    - Removes all usage tracking data
    - Does NOT reset rate limits (those are in separate storage)
    - Cannot be undone
    - Should be authenticated in production

    Use cases:
    - Testing/development
    - Privacy compliance (GDPR data deletion)
    - Analytics reset
    """
    try:
        from ..utils.rate_limit_helpers import get_tracker

        tracker = get_tracker()
        count = tracker.clear()

        logger.warning(f"Rate limit tracking cleared - {count} entries removed")

        return {
            "status": "ok",
            "message": "Tracking data cleared successfully",
            "entries_removed": count
        }

    except Exception as e:
        logger.error(f"Error clearing rate limit tracking: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to clear tracking: {str(e)}"
        )
