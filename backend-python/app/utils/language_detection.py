"""
Language detection utilities
Supports Portuguese, English, and Spanish
"""

from langdetect import detect, LangDetectException
from typing import Optional


def detect_language(text: str) -> Optional[str]:
    """
    Detect language of text
    Returns: 'pt', 'en', 'es', or None if detection fails
    """
    try:
        # langdetect returns ISO 639-1 codes
        lang = detect(text)

        # Map to supported languages
        if lang in ['pt', 'en', 'es']:
            return lang

        # Return None for unsupported languages
        return None
    except LangDetectException:
        return None


def detect_languages(resume_text: str, job_text: str) -> dict:
    """
    Detect languages of resume and job description
    Returns dict with language info and compatibility
    """
    resume_lang = detect_language(resume_text) or 'en'
    job_lang = detect_language(job_text) or 'en'

    return {
        "resume": resume_lang,
        "job": job_lang,
        "match": resume_lang == job_lang,
        "compatible": resume_lang == job_lang
    }


def get_spacy_model_name(language: str) -> str:
    """
    Get spaCy model name for language
    """
    model_map = {
        'pt': 'pt_core_news_lg',
        'en': 'en_core_web_lg',
        'es': 'es_core_news_lg'
    }
    return model_map.get(language, 'en_core_web_lg')
