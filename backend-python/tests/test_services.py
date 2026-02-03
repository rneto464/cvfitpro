"""
Service Unit Tests
"""

import pytest
from app.services.nlp_service import nlp_service
from app.services.keyword_service import keyword_service
from app.services.similarity_service import similarity_service
from app.utils.text_processing import (
    normalize_text,
    extract_metrics,
    extract_action_verbs,
    detect_sections
)


def test_normalize_text():
    """Test text normalization"""
    text = "  Multiple   spaces   here  "
    result = normalize_text(text)
    assert result == "Multiple spaces here"


def test_extract_metrics():
    """Test metrics extraction"""
    text = "Increased performance by 40% and served 10000+ users"
    metrics = extract_metrics(text)
    assert "40%" in metrics
    assert any("users" in m.lower() for m in metrics)


def test_extract_action_verbs():
    """Test action verb extraction"""
    text = "Developed and implemented solutions, managed team, improved processes"
    verbs = extract_action_verbs(text)
    assert len(verbs) > 0
    assert any(v in ["developed", "implemented", "managed", "improved"] for v in [v.lower() for v in verbs])


def test_detect_sections():
    """Test section detection"""
    text = """
    EXPERIENCE
    Software Engineer at Company

    EDUCATION
    Computer Science

    SKILLS
    Python, Java
    """
    sections = detect_sections(text)
    assert sections["experience"] == True
    assert sections["education"] == True
    assert sections["skills"] == True


def test_keyword_extraction():
    """Test RAKE keyword extraction"""
    text = "Python developer with expertise in machine learning and data science"
    keywords = keyword_service.extract_keywords(text, language='en', top_n=10)
    assert len(keywords) > 0
    assert any("python" in kw["term"].lower() for kw in keywords)


def test_semantic_similarity():
    """Test semantic similarity calculation"""
    text1 = "Python developer with FastAPI experience"
    text2 = "Looking for Python engineer with FastAPI knowledge"

    similarity = similarity_service.calculate_similarity(text1, text2)
    assert 0 <= similarity <= 1
    assert similarity > 0.5  # Should be fairly similar


def test_entity_extraction():
    """Test NER entity extraction"""
    text = "Worked at Google as Software Engineer using Python and Docker"
    entities = nlp_service.extract_entities(text, language='en')

    assert "skills" in entities
    assert "companies" in entities
    assert isinstance(entities["skills"], list)
