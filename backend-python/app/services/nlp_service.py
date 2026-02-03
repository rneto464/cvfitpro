"""
MVP NLP Service - Lightweight approach using regex and simple patterns
For MVP: Focus on speed and low resource usage
"""

import re
from typing import List, Dict, Optional
import logging
from langdetect import detect, LangDetectException

logger = logging.getLogger(__name__)


class NLPService:
    """Lightweight NLP service for MVP using regex patterns"""

    def __init__(self):
        """Initialize with pattern dictionaries"""
        self.skills_patterns = self._load_skills_patterns()
        self.company_indicators = ['inc', 'ltd', 'llc', 'corp', 'sa', 'ltda']
        logger.info("Initialized lightweight NLP service for MVP")

    def _load_skills_patterns(self) -> Dict[str, List[str]]:
        """Common tech skills patterns"""
        return {
            'programming': ['python', 'java', 'javascript', 'c++', 'c#', 'ruby', 'php', 'go', 'rust', 'typescript', 'kotlin', 'swift'],
            'web': ['react', 'angular', 'vue', 'html', 'css', 'node', 'django', 'flask', 'fastapi', 'express', 'nextjs'],
            'database': ['sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'oracle', 'dynamodb', 'cassandra'],
            'cloud': ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'gitlab'],
            'data': ['pandas', 'numpy', 'scikit-learn', 'tensorflow', 'pytorch', 'spark', 'hadoop'],
            'tools': ['git', 'jira', 'confluence', 'slack', 'trello', 'agile', 'scrum']
        }
    
    def detect_language(self, text: str) -> str:
        """Detect language using langdetect (fast and lightweight)"""
        try:
            lang = detect(text[:1000])  # Use first 1000 chars
            if lang in ['pt', 'en', 'es']:
                return lang
            return 'en'  # Default to English
        except LangDetectException:
            logger.warning("Language detection failed, defaulting to English")
            return 'en'

    def extract_entities(self, text: str, language: str = 'en') -> Dict[str, List[str]]:
        """
        Extract named entities using lightweight regex patterns
        Returns categorized entities: skills, companies, roles, education
        """
        text_lower = text.lower()
        
        entities = {
            "skills": [],
            "companies": [],
            "roles": [],
            "education": []
        }

        try:
            # Extract skills using patterns
            for category, skills_list in self.skills_patterns.items():
                for skill in skills_list:
                    if re.search(rf'\b{re.escape(skill)}\b', text_lower):
                        entities["skills"].append(skill.capitalize())

            # Extract companies (words followed by company indicators)
            company_pattern = r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:' + '|'.join(self.company_indicators) + r')\b'
            companies = re.findall(company_pattern, text, re.IGNORECASE)
            entities["companies"] = list(set(companies))[:10]  # Limit to 10

            # Extract job titles (common patterns)
            title_patterns = [
                r'\b(senior|junior|lead|principal|staff|mid-level)?\s*(software|data|machine learning|ml|frontend|backend|full[ -]?stack|devops)\s+(engineer|developer|architect|analyst)\b',
                r'\b(project|product|engineering|technical)\s+manager\b',
                r'\b(cto|ceo|cfo|coo|vp|director)\b'
            ]
            for pattern in title_patterns:
                roles = re.findall(pattern, text, re.IGNORECASE)
                for role in roles:
                    if isinstance(role, tuple):
                        role_text = ' '.join(filter(None, role)).strip()
                        if role_text:
                            entities["roles"].append(role_text.title())
                    else:
                        entities["roles"].append(role.title())

            # Extract education (university keywords)
            edu_keywords = ['university', 'college', 'institute', 'school', 'universidade', 'faculdade', 'instituto']
            for keyword in edu_keywords:
                if keyword in text_lower:
                    # Find words around the keyword
                    pattern = rf'(\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+{keyword}'
                    matches = re.findall(pattern, text, re.IGNORECASE)
                    entities["education"].extend(matches)

            # Deduplicate all
            for key in entities:
                entities[key] = list(set(entities[key]))[:15]  # Limit each to 15 items

            return entities

        except Exception as e:
            logger.error(f"Entity extraction failed: {e}")
            return {"skills": [], "companies": [], "roles": [], "education": []}

    def extract_action_verbs(self, text: str, language: str = 'en') -> List[str]:
        """
        Extract action verbs using regex patterns (MVP approach)
        """
        action_verbs_dict = {
            'en': ["achieved", "developed", "implemented", "managed", "led", "created",
                   "designed", "built", "improved", "increased", "reduced", "optimized",
                   "established", "launched", "delivered", "coordinated", "executed"],
            'pt': ["alcançou", "desenvolveu", "implementou", "gerenciou", "liderou",
                   "criou", "projetou", "construiu", "melhorou", "aumentou", "reduziu",
                   "estabeleceu", "lançou", "entregou", "coordenou", "executou"],
            'es': ["logró", "desarrolló", "implementó", "gestionó", "dirigió",
                   "creó", "diseñó", "construyó", "mejoró", "aumentó", "redujo",
                   "estableció", "lanzó", "entregó", "coordinó", "ejecutó"]
        }

        verbs = []
        text_lower = text.lower()
        target_verbs = action_verbs_dict.get(language, action_verbs_dict['en'])

        for verb in target_verbs:
            if re.search(rf'\b{re.escape(verb)}\w*\b', text_lower):
                verbs.append(verb)

        return list(set(verbs))

    def analyze_sentence_structure(self, text: str, language: str = 'en') -> Dict:
        """
        Simple sentence analysis using punctuation (MVP approach)
        """
        try:
            # Split by sentence-ending punctuation
            sentences = re.split(r'[.!?]+', text)
            sentences = [s.strip() for s in sentences if s.strip()]

            if not sentences:
                return {"avg_sentence_length": 0, "complex_sentences": 0, "total_sentences": 0}

            # Count words
            total_words = sum(len(sent.split()) for sent in sentences)
            avg_length = total_words / len(sentences) if sentences else 0

            # Simple complexity check (has conjunctions/commas)
            complex_count = sum(1 for sent in sentences if ',' in sent or ' and ' in sent.lower() or ' but ' in sent.lower())

            return {
                "avg_sentence_length": round(avg_length, 1),
                "complex_sentences": complex_count,
                "total_sentences": len(sentences)
            }

        except Exception as e:
            logger.error(f"Sentence analysis failed: {e}")
            return {"avg_sentence_length": 0, "complex_sentences": 0, "total_sentences": 0}


# Global instance
nlp_service = NLPService()
