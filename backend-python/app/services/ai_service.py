"""
AI Service using Anthropic Claude or OpenAI
Generates interpretable insights and recommendations
"""

import anthropic
import openai
from typing import List, Dict
import logging
import json
from ..config import settings

logger = logging.getLogger(__name__)


class AIService:
    """Service for AI-powered resume analysis"""

    def __init__(self):
        """Initialize AI client based on configured provider"""
        self.provider = settings.ai_provider.lower()

        if self.provider == "anthropic" and settings.anthropic_api_key:
            self.anthropic_client = anthropic.Anthropic(
                api_key=settings.anthropic_api_key
            )
            logger.info("Initialized Anthropic Claude client")
        elif self.provider == "openai" and settings.openai_api_key:
            openai.api_key = settings.openai_api_key
            logger.info("Initialized OpenAI client")
        else:
            logger.warning("No AI provider configured")

    def generate_insights(
        self,
        resume_text: str,
        job_description: str,
        similarity_score: float,
        matched_keywords: List[Dict],
        missing_keywords: List[Dict],
        entities: Dict
    ) -> Dict:
        """
        Generate AI-powered insights about the resume
        Returns strengths, weaknesses, recommendations
        """
        try:
            # Prepare context
            matched_terms = [kw["term"] for kw in matched_keywords[:10]]
            missing_terms = [kw["term"] for kw in missing_keywords[:10]]

            prompt = self._build_analysis_prompt(
                resume_text[:3000],  # Limit length
                job_description[:2000],
                similarity_score,
                matched_terms,
                missing_terms,
                entities
            )

            if self.provider == "anthropic":
                insights = self._call_anthropic(prompt)
            elif self.provider == "openai":
                insights = self._call_openai(prompt)
            else:
                # Fallback to rule-based insights
                insights = self._generate_rule_based_insights(
                    similarity_score,
                    matched_keywords,
                    missing_keywords
                )

            return insights

        except Exception as e:
            logger.error(f"AI insights generation failed: {e}")
            # Return fallback insights
            return self._generate_rule_based_insights(
                similarity_score,
                matched_keywords,
                missing_keywords
            )

    def _build_analysis_prompt(
        self,
        resume_text: str,
        job_description: str,
        similarity_score: float,
        matched_terms: List[str],
        missing_terms: List[str],
        entities: Dict
    ) -> str:
        """
        Build comprehensive analysis prompt
        """
        return f"""You are an expert ATS (Applicant Tracking System) and career coach. Analyze this resume against the job description.

RESUME EXCERPT:
{resume_text}

JOB DESCRIPTION:
{job_description}

ANALYSIS DATA:
- Semantic Similarity Score: {similarity_score * 100:.1f}/100
- Matched Keywords: {', '.join(matched_terms)}
- Missing Keywords: {', '.join(missing_terms)}
- Extracted Skills: {', '.join(entities.get('skills', [])[:10])}

Provide a structured analysis in JSON format with these exact keys:

{{
  "strengths": [
    "List 3-4 specific strengths of this resume for this role"
  ],
  "weaknesses": [
    "List 3-4 specific weaknesses or gaps"
  ],
  "recommendations": [
    "List 5-7 specific, actionable recommendations to improve the resume"
  ],
  "missing_keywords_explanation": "A brief paragraph (2-3 sentences) explaining why the missing keywords are important and how to incorporate them naturally"
}}

Focus on:
1. Specific technical skills and qualifications match
2. Experience relevance and presentation
3. Keywords and ATS optimization
4. Formatting and structure
5. Quantifiable achievements

Be specific, actionable, and constructive. Avoid generic advice."""

    def _call_anthropic(self, prompt: str) -> Dict:
        """
        Call Anthropic Claude API
        """
        try:
            message = self.anthropic_client.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=2000,
                temperature=0.7,
                messages=[{
                    "role": "user",
                    "content": prompt
                }]
            )

            # Parse JSON response
            response_text = message.content[0].text

            # Extract JSON from markdown code blocks if present
            if "```json" in response_text:
                json_start = response_text.find("```json") + 7
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()
            elif "```" in response_text:
                json_start = response_text.find("```") + 3
                json_end = response_text.find("```", json_start)
                response_text = response_text[json_start:json_end].strip()

            insights = json.loads(response_text)

            return {
                "strengths": insights.get("strengths", []),
                "weaknesses": insights.get("weaknesses", []),
                "recommendations": insights.get("recommendations", []),
                "missing_keywords_explanation": insights.get("missing_keywords_explanation", "")
            }

        except Exception as e:
            logger.error(f"Anthropic API call failed: {e}")
            raise

    def _call_openai(self, prompt: str) -> Dict:
        """
        Call OpenAI API
        """
        try:
            response = openai.chat.completions.create(
                model="gpt-4-turbo-preview",
                messages=[
                    {"role": "system", "content": "You are an expert ATS and career coach. Always respond with valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=2000,
                response_format={"type": "json_object"}
            )

            insights = json.loads(response.choices[0].message.content)

            return {
                "strengths": insights.get("strengths", []),
                "weaknesses": insights.get("weaknesses", []),
                "recommendations": insights.get("recommendations", []),
                "missing_keywords_explanation": insights.get("missing_keywords_explanation", "")
            }

        except Exception as e:
            logger.error(f"OpenAI API call failed: {e}")
            raise

    def _generate_rule_based_insights(
        self,
        similarity_score: float,
        matched_keywords: List[Dict],
        missing_keywords: List[Dict]
    ) -> Dict:
        """
        Generate rule-based insights as fallback
        """
        strengths = []
        weaknesses = []
        recommendations = []

        # Analyze similarity score
        if similarity_score >= 0.7:
            strengths.append("Forte alinhamento semântico com os requisitos da vaga")
        elif similarity_score < 0.5:
            weaknesses.append("Baixa similaridade semântica com a descrição da vaga")

        # Analyze keyword matches
        high_importance_matches = [kw for kw in matched_keywords if kw.get("importance") == "high"]
        if len(high_importance_matches) >= 5:
            strengths.append(f"Boa cobertura de palavras-chave críticas ({len(high_importance_matches)} correspondências de alta importância)")
        elif len(high_importance_matches) < 3:
            weaknesses.append("Cobertura insuficiente de palavras-chave de alta importância")

        # Analyze missing keywords
        high_importance_missing = [kw for kw in missing_keywords if kw.get("importance") == "high"]
        if high_importance_missing:
            missing_terms = [kw["term"] for kw in high_importance_missing[:5]]
            weaknesses.append(f"Palavras-chave críticas ausentes: {', '.join(missing_terms)}")
            recommendations.append(f"Incorpore essas palavras-chave essenciais: {', '.join(missing_terms)}")

        # Generic recommendations
        recommendations.extend([
            "Use verbos de ação específicos para descrever conquistas (desenvolveu, implementou, liderou)",
            "Adicione métricas quantificáveis para demonstrar impacto (porcentagens, números, valores)",
            "Garanta que o formato do currículo seja amigável ao ATS (seções padrão, sem tabelas)",
            "Adapte seu currículo especificamente para esta descrição de vaga",
            "Inclua certificações relevantes e habilidades técnicas em uma seção dedicada"
        ])

        # Ensure we have content
        if not strengths:
            strengths.append("Currículo tem potencial com melhorias direcionadas")
        if not weaknesses:
            weaknesses.append("Pequenas melhorias recomendadas para desempenho ideal no ATS")

        return {
            "strengths": strengths[:4],
            "weaknesses": weaknesses[:4],
            "recommendations": recommendations[:7],
            "missing_keywords_explanation": "The missing keywords represent critical skills and technologies mentioned in the job description. Review the job posting carefully and incorporate these terms naturally in your experience descriptions where you have relevant expertise."
        }


# Global instance
ai_service = AIService()
