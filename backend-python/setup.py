"""
Setup script for development
"""

from setuptools import setup, find_packages

setup(
    name="ats-analysis-backend",
    version="1.0.0",
    description="Intelligent ATS Resume Analysis Backend",
    packages=find_packages(),
    python_requires=">=3.11",
    install_requires=[
        "fastapi>=0.115.0",
        "uvicorn[standard]>=0.34.0",
        "spacy>=3.8.2",
        "sentence-transformers>=3.3.1",
        "rake-nltk>=1.0.6",
        "anthropic>=0.39.0",
        "openai>=1.54.5",
        "presidio-analyzer>=2.2.355",
        "scikit-learn>=1.5.2",
        "pydantic>=2.9.2",
    ],
    extras_require={
        "dev": [
            "pytest>=8.3.4",
            "pytest-asyncio>=0.24.0",
            "pytest-cov>=4.1.0",
            "black>=23.0.0",
            "flake8>=6.0.0",
        ]
    }
)
