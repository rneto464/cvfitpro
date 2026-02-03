"""
Pydantic models for request/response validation
"""

from pydantic import BaseModel, Field, field_validator
from typing import List, Dict, Literal, Optional, Any
from enum import Enum


class LanguageEnum(str, Enum):
    """Supported languages"""
    PT = "pt"
    EN = "en"
    ES = "es"


class ImportanceLevel(str, Enum):
    """Keyword importance levels"""
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class ScoreLevel(str, Enum):
    """Níveis de interpretação da pontuação"""
    EXCELLENT = "excelente"
    GOOD = "bom"
    FAIR = "regular"
    POOR = "fraco"


class AnalyzeRequest(BaseModel):
    """Request model for resume analysis"""
    resume_text: str = Field(..., min_length=100, description="Resume text content")
    job_description: str = Field(..., min_length=50, description="Job description text")
    language: Optional[LanguageEnum] = Field(None, description="Optional language override (auto-detect if not provided)")

    @field_validator('resume_text')
    @classmethod
    def validate_resume_text(cls, v: str) -> str:
        if len(v.strip()) < 100:
            raise ValueError("O texto do currículo deve ter pelo menos 100 caracteres")
        return v.strip()

    @field_validator('job_description')
    @classmethod
    def validate_job_description(cls, v: str) -> str:
        if len(v.strip()) < 50:
            raise ValueError("A descrição da vaga deve ter pelo menos 50 caracteres")
        return v.strip()


class KeywordExtractRequest(BaseModel):
    """Request model for keyword extraction"""
    text: str = Field(..., min_length=10, description="Text to extract keywords from")


class KeywordMatch(BaseModel):
    """Matched keyword details"""
    term: str
    importance: ImportanceLevel
    resume_count: int
    job_count: int


class MissingKeyword(BaseModel):
    """Missing keyword details"""
    term: str
    importance: ImportanceLevel
    context: Optional[str] = None


class KeywordAnalysis(BaseModel):
    """Keyword matching analysis"""
    matched: List[KeywordMatch]
    missing: List[MissingKeyword]


class LanguageInfo(BaseModel):
    """Language detection information"""
    resume: LanguageEnum
    job: LanguageEnum
    match: bool


class SemanticAnalysis(BaseModel):
    """Semantic similarity analysis"""
    similarity_score: float = Field(..., ge=0.0, le=1.0)
    top_matches: List[str]
    semantic_gaps: List[str]


class EntityExtraction(BaseModel):
    """Named entity extraction results"""
    skills: List[str]
    companies: List[str]
    roles: List[str]
    education: List[str]


class ExperienceAnalysis(BaseModel):
    """Experience quality analysis"""
    years_mentioned: Optional[int] = None
    action_verbs: List[str]
    metrics: List[str]
    timeline_quality: str


class AIInsights(BaseModel):
    """AI-generated insights"""
    strengths: List[str]
    weaknesses: List[str]
    recommendations: List[str]
    missing_keywords_explanation: str


class ScoreBreakdown(BaseModel):
    """Detailed score breakdown"""
    semantic_similarity: int = Field(..., ge=0, le=40)
    keyword_match: int = Field(..., ge=0, le=30)
    experience: int = Field(..., ge=0, le=15)
    format: int = Field(..., ge=0, le=15)


class ScoreInterpretation(BaseModel):
    """Score interpretation"""
    level: ScoreLevel
    message: str


class AnalyzeResponse(BaseModel):
    """Complete analysis response"""
    score: int = Field(..., ge=0, le=100)
    score_breakdown: ScoreBreakdown
    interpretation: ScoreInterpretation
    languages: LanguageInfo
    keywords: KeywordAnalysis
    semantic_analysis: SemanticAnalysis
    entities: EntityExtraction
    experience_analysis: ExperienceAnalysis
    ai_insights: AIInsights
    format_issues: List[str]


class ExtractKeywordsResponse(BaseModel):
    """Keyword extraction response"""
    keywords: List[Dict[str, Any]]


class HealthResponse(BaseModel):
    """Health check response"""
    status: str
    versao: str
    servicos_carregados: Dict[str, bool]


# ============================================================================
# Rate Limiting Models
# ============================================================================

class RateLimitTier(str, Enum):
    """Rate limit tiers"""
    FREE = "free"
    AUTHENTICATED = "authenticated"
    PREMIUM = "premium"


class TierLimits(BaseModel):
    """Rate limit configuration for a tier"""
    analyses_per_day: int
    requests_per_hour: int
    burst_per_10s: Any  # Can be int or "unlimited"
    description: str


class RateLimitStatus(BaseModel):
    """Current rate limit status for a user"""
    tier: RateLimitTier
    identifier_type: str
    limits: TierLimits
    usage: Dict[str, Any]
    upgrade_available: bool


class RateLimitInfo(BaseModel):
    """Information about all rate limit tiers"""
    free: TierLimits
    authenticated: TierLimits
    premium: TierLimits
    note: str


class RateLimitError(BaseModel):
    """Rate limit exceeded error response"""
    error: str
    message: str
    current_tier: RateLimitTier
    identifier_type: str
    retry_after_seconds: Any
    limits: Dict[str, Any]
    suggestions: List[str]
    upgrade_info: Optional[Dict[str, Any]] = None
