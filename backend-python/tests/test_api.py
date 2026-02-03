"""
API Integration Tests
"""

import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_check():
    """Test health check endpoint"""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "version" in data
    assert "models_loaded" in data


def test_root_endpoint():
    """Test root endpoint"""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "name" in data
    assert "version" in data


def test_analyze_resume_success():
    """Test successful resume analysis"""
    request_data = {
        "resume_text": """
        João Silva
        Software Engineer

        Experience:
        - Developed Python applications for 5+ years
        - Implemented microservices using FastAPI and Docker
        - Led team of 3 developers
        - Increased performance by 40%

        Skills: Python, FastAPI, Docker, PostgreSQL
        Education: Computer Science, USP
        """,
        "job_description": """
        We are looking for a Senior Python Developer with experience in:
        - Python 5+ years
        - FastAPI framework
        - Docker and containerization
        - PostgreSQL database
        - Microservices architecture
        """
    }

    response = client.post("/api/v1/analyze", json=request_data)
    assert response.status_code == 200

    data = response.json()
    assert "score" in data
    assert 0 <= data["score"] <= 100
    assert "score_breakdown" in data
    assert "keywords" in data
    assert "semantic_analysis" in data
    assert "ai_insights" in data


def test_analyze_resume_validation():
    """Test request validation"""
    # Too short resume
    response = client.post("/api/v1/analyze", json={
        "resume_text": "Short",
        "job_description": "Short"
    })
    assert response.status_code == 422  # Validation error


def test_extract_keywords():
    """Test keyword extraction"""
    request_data = {
        "text": "Python developer with experience in FastAPI, Docker, and PostgreSQL"
    }

    response = client.post("/api/v1/extract-keywords", json=request_data)
    assert response.status_code == 200

    data = response.json()
    assert "keywords" in data
    assert len(data["keywords"]) > 0
