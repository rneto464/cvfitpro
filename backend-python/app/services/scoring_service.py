"""
Scoring Service
Calculates comprehensive ATS score based on multiple factors
"""

from typing import Dict, List
import logging
from ..utils.text_processing import (
    extract_metrics,
    extract_action_verbs,
    extract_years_of_experience,
    count_date_ranges,
    detect_sections,
    has_bullet_points,
    estimate_word_count,
    has_contact_info
)

logger = logging.getLogger(__name__)


class ScoringService:
    """Service for calculating ATS scores"""

    def calculate_score(
        self,
        semantic_similarity: float,
        keyword_match_rate: float,
        matched_keywords: List[Dict],
        resume_text: str,
        languages_match: bool
    ) -> Dict:
        """
        Calculate comprehensive ATS score

        Score Breakdown (all 0-100):
        - Keywords (Semantic + Keyword Match): 40% weight
        - Experience Quality: 20% weight  
        - Format Quality: 20% weight
        - Skills: 20% weight

        Total: 0-100 (weighted average)
        """
        try:
            # Calculate component scores (all 0-100)
            keyword_score = self._calculate_keyword_score(
                semantic_similarity,
                keyword_match_rate,
                matched_keywords
            )
            experience_score = self._calculate_experience_score(resume_text)
            format_score = self._calculate_format_score(resume_text)
            # Skills score uses keyword matching as proxy
            skills_score = keyword_score

            # Calculate weighted total (40% keywords, 20% experience, 20% format, 20% skills)
            total = (keyword_score * 0.4) + (experience_score * 0.2) + (format_score * 0.2) + (skills_score * 0.2)

            # Apply language mismatch penalty
            if not languages_match:
                total = min(total, 20)  # Cap at 20 if languages don't match

            # Get interpretation
            interpretation = self._get_interpretation(total)

            return {
                "score": round(total),
                "score_breakdown": {
                    "keyword_match": round(keyword_score),
                    "experience": round(experience_score),
                    "format": round(format_score)
                },
                "interpretation": interpretation
            }

        except Exception as e:
            logger.error(f"Score calculation failed: {e}")
            return {
                "score": 0,
                "score_breakdown": {
                    "semantic_similarity": 0,
                    "keyword_match": 0,
                    "experience": 0,
                    "format": 0
                },
                "interpretation": {
                    "level": "fraco",
                    "message": "Score calculation failed"
                }
            }

    def _calculate_keyword_score(
        self,
        semantic_similarity: float,
        match_rate: float,
        matched_keywords: List[Dict]
    ) -> float:
        """
        Calculate combined keyword/similarity score (0-100)
        Combines semantic similarity (60%) with keyword matching (40%)
        """
        if not matched_keywords:
            # Use only semantic similarity if no keywords
            return semantic_similarity * 100

        # Semantic component (0-60 points of 100)
        semantic_component = semantic_similarity * 60
        
        # Keyword component (0-40 points of 100)
        weighted_matches = 0
        total_weight = 0
        
        for kw in matched_keywords:
            importance = kw.get("importance", "medium")
            weight = 3 if importance == "high" else 2 if importance == "medium" else 1
            
            # Bonus for multiple occurrences
            count = kw.get("resume_count", 1)
            density_bonus = min(count * 0.1, 0.5)
            
            weighted_matches += weight * (1 + density_bonus)
            total_weight += weight
        
        # Calculate keyword match rate
        if total_weight > 0:
            keyword_component = (weighted_matches / total_weight) * 40
        else:
            keyword_component = 0
            
        # Bonus for high match rate (80%+)
        if match_rate >= 0.8:
            bonus = (match_rate - 0.8) * 20
            keyword_component += bonus
        
        total_score = semantic_component + keyword_component
        return min(100, total_score)

    def _calculate_experience_score(self, resume_text: str) -> float:
        """
        Calculate experience quality score (0-100)
        Based on:
        - Years mentioned
        - Date ranges
        - Action verbs
        - Quantifiable metrics
        """
        score = 0
        max_score = 20  # Base points for normalization

        # Years of experience (max 8 points)
        years = extract_years_of_experience(resume_text)
        if years >= 7:
            score += 8
        elif years >= 5:
            score += 7
        elif years >= 3:
            score += 5
        elif years >= 1:
            score += 3

        # Date ranges (max 4 points)
        date_count = count_date_ranges(resume_text)
        if date_count >= 3:
            score += 4
        elif date_count >= 2:
            score += 2
        elif date_count >= 1:
            score += 1

        # Action verbs (max 4 points)
        action_verbs = extract_action_verbs(resume_text)
        verb_count = len(action_verbs)
        if verb_count >= 8:
            score += 4
        elif verb_count >= 5:
            score += 3
        elif verb_count >= 3:
            score += 2
        elif verb_count >= 1:
            score += 1

        # Quantifiable metrics (max 4 points)
        metrics = extract_metrics(resume_text)
        metric_count = len(metrics)
        if metric_count >= 5:
            score += 4
        elif metric_count >= 3:
            score += 2
        elif metric_count >= 1:
            score += 1

        # Convert to 0-100 scale
        score_percentage = (score / max_score) * 100
        return min(100, score_percentage)

    def _calculate_format_score(self, resume_text: str) -> float:
        """
        Calculate format quality score (0-100)
        Based on:
        - Essential sections present
        - Structured content (bullets)
        - Reasonable length
        - Contact information
        """
        score = 0
        max_score = 20  # Base points for normalization

        # Essential sections (max 8 points)
        sections = detect_sections(resume_text)
        essential = ["experience", "education", "skills", "contact"]
        for section in essential:
            if sections.get(section):
                score += 2

        # Optional sections (max 4 points)
        optional = ["summary", "projects", "certifications", "awards"]
        for section in optional:
            if sections.get(section):
                score += 1

        # Structured content (max 4 points)
        if has_bullet_points(resume_text):
            score += 4

        # Length (max 4 points)
        word_count = estimate_word_count(resume_text)
        if 300 <= word_count <= 1500:
            score += 4  # Ideal
        elif 200 <= word_count <= 2000:
            score += 2  # Acceptable
        elif word_count > 100:
            score += 1  # Minimal

        # Convert to 0-100 scale
        score_percentage = (score / max_score) * 100
        return min(100, score_percentage)

    def _get_interpretation(self, score: int) -> Dict:
        """
        Get score interpretation
        """
        if score >= 80:
            return {
                "level": "excelente",
                "message": "Excelente compatibilidade com a vaga! Seu currículo está muito bem otimizado."
            }
        elif score >= 60:
            return {
                "level": "bom",
                "message": "Boa compatibilidade. Algumas melhorias podem aumentar suas chances."
            }
        elif score >= 40:
            return {
                "level": "regular",
                "message": "Compatibilidade moderada. Recomendamos otimizar seu currículo para esta vaga."
            }
        else:
            return {
                "level": "fraco",
                "message": "Baixa compatibilidade. Considere adaptar seu currículo para corresponder melhor aos requisitos."
            }


# Global instance
scoring_service = ScoringService()
