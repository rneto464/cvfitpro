# ATS Resume Analysis Backend

Production-ready Python backend for intelligent resume analysis using advanced NLP and AI.

## Features

- **Semantic Analysis**: Uses Sentence-BERT for understanding context and synonyms
- **Keyword Extraction**: RAKE algorithm for automatic keyword extraction (no hardcoded patterns)
- **NLP Processing**: spaCy for tokenization, NER, POS tagging, and dependency parsing
- **AI Insights**: Claude/GPT-4 for actionable recommendations
- **PII Protection**: Presidio for LGPD/GDPR compliance
- **Multilingual**: Supports Portuguese, English, and Spanish
- **Production-Ready**: Docker, health checks, proper error handling

## Tech Stack

- **FastAPI** - Modern async web framework
- **spaCy** - Industrial-strength NLP
- **Sentence-BERT** - Semantic embeddings
- **RAKE-NLTK** - Keyword extraction
- **Anthropic Claude** - AI analysis (primary)
- **OpenAI GPT-4** - AI analysis (fallback)
- **Presidio** - PII detection and removal
- **scikit-learn** - ML utilities (cosine similarity)

## Installation

### Prerequisites

- Python 3.11+
- 4GB+ RAM (for spaCy models)
- API keys (Anthropic or OpenAI)

### Local Setup

1. **Clone and navigate to directory**

```bash
cd backend-python
```

2. **Create virtual environment**

```bash
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate
```

3. **Install dependencies**

```bash
pip install -r requirements.txt
```

4. **Download spaCy models**

```bash
python -m spacy download pt_core_news_lg
python -m spacy download en_core_web_lg
python -m spacy download es_core_news_lg
```

5. **Configure environment**

```bash
cp .env.example .env
# Edit .env with your API keys
```

6. **Run the server**

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API will be available at `http://localhost:8000`

### Docker Setup

1. **Configure environment**

```bash
cp .env.example .env
# Edit .env with your API keys
```

2. **Build and run**

```bash
docker-compose up -d
```

3. **View logs**

```bash
docker-compose logs -f
```

4. **Stop**

```bash
docker-compose down
```

## API Endpoints

### Health Check

```http
GET /api/v1/health
```

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "models_loaded": {
    "spacy_pt": true,
    "spacy_en": true,
    "spacy_es": true,
    "sentence_transformer": true,
    "pii_analyzer": true
  }
}
```

### Analyze Resume

```http
POST /api/v1/analyze
```

**Request:**
```json
{
  "resume_text": "Your resume text here...",
  "job_description": "Job description text here...",
  "language": "pt"  // optional: "pt", "en", "es" (auto-detected if not provided)
}
```

**Response:**
```json
{
  "score": 85,
  "score_breakdown": {
    "semantic_similarity": 38,
    "keyword_match": 28,
    "experience": 14,
    "format": 15
  },
  "interpretation": {
    "level": "excellent",
    "message": "Excelente compatibilidade com a vaga!"
  },
  "languages": {
    "resume": "pt",
    "job": "pt",
    "match": true
  },
  "keywords": {
    "matched": [
      {
        "term": "Python",
        "importance": "high",
        "resume_count": 3,
        "job_count": 2
      }
    ],
    "missing": [
      {
        "term": "Kubernetes",
        "importance": "high",
        "context": "Required for role"
      }
    ]
  },
  "semantic_analysis": {
    "similarity_score": 0.85,
    "top_matches": ["distributed systems", "microservices"],
    "semantic_gaps": ["cloud architecture", "CI/CD"]
  },
  "entities": {
    "skills": ["Python", "PostgreSQL", "Docker"],
    "companies": ["Google", "Microsoft"],
    "roles": ["Senior Developer", "Tech Lead"],
    "education": ["Computer Science"]
  },
  "experience_analysis": {
    "years_mentioned": 7,
    "action_verbs": ["developed", "led", "implemented"],
    "metrics": ["30%", "100+ users"],
    "timeline_quality": "excellent"
  },
  "ai_insights": {
    "strengths": ["Strong technical background", "..."],
    "weaknesses": ["Missing cloud certifications", "..."],
    "recommendations": ["Add Kubernetes experience", "..."],
    "missing_keywords_explanation": "..."
  },
  "format_issues": ["Add more action verbs", "..."]
}
```

### Extract Keywords

```http
POST /api/v1/extract-keywords
```

**Request:**
```json
{
  "text": "Text to extract keywords from..."
}
```

**Response:**
```json
{
  "keywords": [
    {
      "term": "machine learning",
      "score": 12.5,
      "importance": "high",
      "count": 3,
      "category": "technical"
    }
  ]
}
```

## Architecture

```
backend-python/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app
│   ├── config.py            # Settings
│   ├── models.py            # Pydantic models
│   ├── api/
│   │   ├── routes.py        # API endpoints
│   │   └── dependencies.py  # Shared dependencies
│   ├── services/
│   │   ├── nlp_service.py       # spaCy NLP
│   │   ├── keyword_service.py   # RAKE extraction
│   │   ├── similarity_service.py # Embeddings + cosine
│   │   ├── ai_service.py        # Claude/GPT
│   │   ├── pii_service.py       # Presidio
│   │   └── scoring_service.py   # Score calculation
│   └── utils/
│       ├── text_processing.py
│       └── language_detection.py
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Scoring System

**Total Score: 0-100 points**

1. **Semantic Similarity (40 points)**
   - Measures contextual alignment using Sentence-BERT
   - Understands synonyms and related concepts
   - Bonus for 80%+ similarity

2. **Keyword Match (30 points)**
   - Weighted by importance (high=3x, medium=2x, low=1x)
   - Uses RAKE algorithm for extraction
   - Bonus for keyword density

3. **Experience Quality (15 points)**
   - Years of experience mentioned
   - Date ranges and timeline
   - Action verbs (achieved, developed, led)
   - Quantifiable metrics (%, numbers, values)

4. **Format Quality (15 points)**
   - Standard sections (Experience, Education, Skills)
   - Structured content (bullet points)
   - Reasonable length (300-1500 words)
   - Contact information present

**Language Mismatch Penalty**: Score capped at 20/100 if languages don't match

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
# AI Provider (required)
ANTHROPIC_API_KEY=sk-ant-api03-...
OPENAI_API_KEY=sk-...  # Fallback
AI_PROVIDER=anthropic  # or openai

# CORS (required for frontend)
CORS_ORIGINS=http://localhost:3000,https://yourdomain.com

# Optional overrides
SPACY_MODEL_PT=pt_core_news_lg
SPACY_MODEL_EN=en_core_web_lg
SPACY_MODEL_ES=es_core_news_lg
SENTENCE_TRANSFORMER_MODEL=paraphrase-multilingual-MiniLM-L12-v2

# Performance
MAX_WORKERS=4
REQUEST_TIMEOUT=30
LOG_LEVEL=INFO
```

## Performance Considerations

- **Model Caching**: spaCy and Sentence-BERT models are loaded once at startup
- **Async Operations**: AI API calls are async for better throughput
- **Request Timeouts**: 30-second default timeout
- **Memory**: Requires ~2-3GB RAM with all models loaded
- **Response Time**: Typically 2-5 seconds per analysis

## Testing

Run tests with pytest:

```bash
pytest
```

Test coverage:

```bash
pytest --cov=app --cov-report=html
```

## Integration with Next.js Frontend

Update your Next.js API route:

```typescript
// app/api/analyze/route.ts
export async function POST(req: Request) {
  const { resumeText, jobDescription } = await req.json();

  const response = await fetch('http://localhost:8000/api/v1/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      resume_text: resumeText,
      job_description: jobDescription
    })
  });

  return Response.json(await response.json());
}
```

## API Documentation

Interactive API docs available at:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## Troubleshooting

### spaCy models not found

```bash
python -m spacy download pt_core_news_lg
python -m spacy download en_core_web_lg
python -m spacy download es_core_news_lg
```

### CUDA/GPU issues

The models work on CPU by default. For GPU support, install PyTorch with CUDA:

```bash
pip install torch --index-url https://download.pytorch.org/whl/cu118
```

### Memory issues

If you encounter memory issues, use smaller spaCy models:

```env
SPACY_MODEL_PT=pt_core_news_sm
SPACY_MODEL_EN=en_core_web_sm
SPACY_MODEL_ES=es_core_news_sm
```

### API timeout

Increase timeout in `.env`:

```env
REQUEST_TIMEOUT=60
```

## Production Deployment

### Docker Production Build

```bash
docker build -t cvpro-backend:latest .
docker run -d -p 8000:8000 --env-file .env cvpro-backend:latest
```

### Best Practices

1. **Use HTTPS** in production
2. **Set proper CORS origins** (no wildcards)
3. **Enable rate limiting** (e.g., with nginx)
4. **Monitor logs** and set up alerts
5. **Use environment secrets** (not .env files)
6. **Scale horizontally** with load balancer

### Health Monitoring

Use the `/api/v1/health` endpoint for:
- Kubernetes liveness/readiness probes
- Load balancer health checks
- Monitoring dashboards

## License

MIT

## Support

For issues and questions, open an issue on GitHub.
