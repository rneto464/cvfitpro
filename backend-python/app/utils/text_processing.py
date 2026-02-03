"""
Text processing utilities
Normalization, cleaning, and preprocessing functions
"""

import re
from unidecode import unidecode
from typing import List


def normalize_text(text: str) -> str:
    """
    Normalize text for processing
    - Converts to lowercase
    - Removes extra whitespace
    - Preserves structure for NLP
    """
    # Remove multiple spaces
    text = re.sub(r'\s+', ' ', text)
    # Strip leading/trailing whitespace
    text = text.strip()
    return text


def remove_accents(text: str) -> str:
    """
    Remove accents from text for matching
    Example: "José" -> "Jose", "ação" -> "acao"
    """
    return unidecode(text)


def clean_text_for_matching(text: str) -> str:
    """
    Clean text for keyword matching
    - Lowercase
    - Remove accents
    - Remove special characters except spaces
    """
    text = text.lower()
    text = remove_accents(text)
    # Keep alphanumeric and spaces
    text = re.sub(r'[^a-z0-9\s]', ' ', text)
    # Remove multiple spaces
    text = re.sub(r'\s+', ' ', text)
    return text.strip()


def extract_metrics(text: str) -> List[str]:
    """
    Extract quantifiable metrics from text
    - Percentages (30%, 50%)
    - Numbers with units (100+ users, $50k)
    - Large numbers (1 million, 5k)
    """
    metrics = []

    # Percentages
    percent_pattern = r'\b\d+(?:\.\d+)?%\b'
    metrics.extend(re.findall(percent_pattern, text))

    # Numbers with units
    units_pattern = r'\b\d+\+?\s*(?:users|clientes|customers|projects?|projetos?|team members|membros|milhões?|millions?)\b'
    metrics.extend(re.findall(units_pattern, text, re.IGNORECASE))

    # Dollar amounts
    dollar_pattern = r'\$\d+(?:[.,]\d+)?[kmb]?'
    metrics.extend(re.findall(dollar_pattern, text, re.IGNORECASE))

    return list(set(metrics))  # Remove duplicates


def extract_action_verbs(text: str) -> List[str]:
    """
    Extract action verbs from text
    Focus on achievement-oriented verbs
    """
    action_verbs = [
        # English
        "achieved", "developed", "implemented", "managed", "led",
        "created", "designed", "built", "improved", "increased",
        "reduced", "optimized", "launched", "delivered", "executed",
        "coordinated", "spearheaded", "established", "automated",
        "streamlined", "architected", "scaled", "transformed",
        # Portuguese
        "alcançou", "desenvolveu", "implementou", "gerenciou", "liderou",
        "criou", "projetou", "construiu", "melhorou", "aumentou",
        "reduziu", "otimizou", "lançou", "entregou", "executou",
        "coordenou", "estabeleceu", "automatizou", "arquitetou",
        "escalou", "transformou",
        # Spanish
        "logró", "desarrolló", "implementó", "gestionó", "dirigió",
        "creó", "diseñó", "construyó", "mejoró", "aumentó",
        "redujo", "optimizó", "lanzó", "entregó", "ejecutó"
    ]

    found_verbs = []
    text_lower = text.lower()

    for verb in action_verbs:
        if re.search(rf'\b{re.escape(verb)}\b', text_lower):
            found_verbs.append(verb)

    return list(set(found_verbs))


def extract_years_of_experience(text: str) -> int:
    """
    Extract years of experience mentioned in text
    Patterns: "5 years", "5+ anos", "cinco anos"
    """
    patterns = [
        r'(\d+)\+?\s*(?:anos?|years?)',
        r'(\d+)\+?\s*(?:años?)'
    ]

    years = []
    for pattern in patterns:
        matches = re.findall(pattern, text, re.IGNORECASE)
        years.extend([int(m) for m in matches])

    return max(years) if years else 0


def has_date_ranges(text: str) -> bool:
    """
    Check if text contains date ranges (experience timeline)
    """
    date_patterns = [
        r'\d{4}\s*[-–—]\s*(?:\d{4}|present|atual|current|presente)',
        r'\d{1,2}/\d{4}\s*[-–—]\s*(?:\d{1,2}/\d{4}|present|atual|current)',
        r'(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+\d{4}\s*[-–—]'
    ]

    for pattern in date_patterns:
        if re.search(pattern, text, re.IGNORECASE):
            return True

    return False


def count_date_ranges(text: str) -> int:
    """
    Count number of date ranges in text
    """
    date_patterns = [
        r'\d{4}\s*[-–—]\s*(?:\d{4}|present|atual|current|presente)',
        r'\d{1,2}/\d{4}\s*[-–—]\s*(?:\d{1,2}/\d{4}|present|atual|current)',
    ]

    count = 0
    for pattern in date_patterns:
        count += len(re.findall(pattern, text, re.IGNORECASE))

    return count


def detect_sections(text: str) -> dict:
    """
    Detect standard resume sections
    Returns dict with section presence flags
    """
    text_lower = text.lower()

    sections = {
        "experience": bool(re.search(r'\b(?:experiência|experience|trabajo|work|professional\s+experience|experiencia\s+profesional)\b', text_lower)),
        "education": bool(re.search(r'\b(?:educação|education|formação|formacion|academic|educational)\b', text_lower)),
        "skills": bool(re.search(r'\b(?:habilidades|skills|competências|competencias|technical\s+skills)\b', text_lower)),
        "contact": bool(re.search(r'\b(?:contato|contact|email|telefone|phone|teléfono)\b', text_lower)),
        "summary": bool(re.search(r'\b(?:resumo|summary|objetivo|objective|perfil|profile)\b', text_lower)),
        "projects": bool(re.search(r'\b(?:projetos?|projects?|portfolio)\b', text_lower)),
        "certifications": bool(re.search(r'\b(?:certificações|certifications|certificates|certificados)\b', text_lower))
    }

    return sections


def has_bullet_points(text: str) -> bool:
    """
    Check if text uses bullet points or numbered lists
    """
    return bool(re.search(r'[•\-\*]\s+', text)) or bool(re.search(r'\d+\.\s+', text))


def estimate_word_count(text: str) -> int:
    """
    Estimate word count in text
    """
    words = re.findall(r'\b\w+\b', text)
    return len(words)


def has_contact_info(text: str) -> dict:
    """
    Check for presence of contact information
    """
    return {
        "email": bool(re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text)),
        "phone": bool(re.search(r'(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,3}\)?[-.\s]?\d{4,5}[-.\s]?\d{4}', text))
    }
