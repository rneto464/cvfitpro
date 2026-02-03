"""
MVP PII Detection - Simple regex-based approach
For production, integrate dedicated PII service
"""

import re
from typing import List, Dict
import logging

logger = logging.getLogger(__name__)


class PIIService:
    """Lightweight PII detection for MVP using regex patterns"""

    def __init__(self):
        """Initialize regex patterns"""
        self.patterns = {
            "email": r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b',
            "phone": r'\b(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?\d{4,5}[-\s]?\d{4}\b',
            "cpf": r'\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b',
            "url": r'https?://[^\s]+',
        }
        logger.info("MVP PII Service initialized with regex patterns")

    def detect_pii(self, text: str, language: str = "en") -> List[Dict]:
        """
        Detect PII using regex patterns (lightweight for MVP)
        Returns list of detected entities with type and location
        """
        try:
            detected = []
            
            for pii_type, pattern in self.patterns.items():
                for match in re.finditer(pattern, text):
                    detected.append({
                        "type": pii_type,
                        "start": match.start(),
                        "end": match.end(),
                        "score": 1.0,  # Regex matches are definitive
                        "text": match.group()
                    })
            
            return detected
            
        except Exception as e:
            logger.error(f"PII detection failed: {e}")
            return []

    def remove_pii(self, text: str, language: str = "en") -> str:
        """
        Remove PII from text using simple replacements
        """
        try:
            cleaned = text
            
            # Replace patterns with placeholders
            cleaned = re.sub(self.patterns["email"], "[EMAIL]", cleaned)
            cleaned = re.sub(self.patterns["phone"], "[PHONE]", cleaned)
            cleaned = re.sub(self.patterns["cpf"], "[CPF]", cleaned)
            cleaned = re.sub(self.patterns["url"], "[URL]", cleaned)
            
            return cleaned
            
        except Exception as e:
            logger.error(f"PII removal failed: {e}")
            return text

    def has_sensitive_pii(self, text: str, language: str = "en") -> bool:
        """
        Check if text contains obvious sensitive patterns (MVP check)
        """
        try:
            # For MVP, check CPF pattern
            return bool(re.search(self.patterns["cpf"], text))
        except Exception as e:
            logger.error(f"PII check failed: {e}")
            return False


# Global instance
pii_service = PIIService()
