# Quick Reference Guide

Fast reference for common tasks and commands.

## Installation

```bash
# 1. Create virtual environment
python -m venv venv

# 2. Activate (Windows)
venv\Scripts\activate

# 3. Activate (Linux/Mac)
source venv/bin/activate

# 4. Install dependencies
pip install -r requirements.txt

# 5. Download models
python -m spacy download pt_core_news_lg
python -m spacy download en_core_web_lg
python -m spacy download es_core_news_lg

# 6. Configure
cp .env.example .env
# Edit .env with your API keys

# 7. Run
uvicorn app.main:app --reload
```

## Quick Start Scripts

**Windows:**
```bash
start.bat
```

**Linux/Mac:**
```bash
chmod +x start.sh
./start.sh
```

## Docker

```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down

# Rebuild
docker-compose up -d --build
```

## API Endpoints

### Health Check
```bash
curl http://localhost:8000/api/v1/health
```

### Analyze Resume
```bash
curl -X POST http://localhost:8000/api/v1/analyze \
  -H "Content-Type: application/json" \
  -d '{"resume_text":"...","job_description":"..."}'
```

### Extract Keywords
```bash
curl -X POST http://localhost:8000/api/v1/extract-keywords \
  -H "Content-Type: application/json" \
  -d '{"text":"..."}'
```

## Environment Variables

```env
# Required
ANTHROPIC_API_KEY=sk-ant-api03-...
CORS_ORIGINS=http://localhost:3000

# Optional
OPENAI_API_KEY=sk-...
AI_PROVIDER=anthropic
SPACY_MODEL_PT=pt_core_news_lg
SPACY_MODEL_EN=en_core_web_lg
SPACY_MODEL_ES=es_core_news_lg
LOG_LEVEL=INFO
```

## Testing

```bash
# All tests
pytest

# With coverage
pytest --cov=app

# Specific test
pytest tests/test_api.py

# Verbose
pytest -v
```

## Common Commands

### Check Python version
```bash
python --version  # Should be 3.11+
```

### List installed packages
```bash
pip list
```

### Update dependencies
```bash
pip install --upgrade -r requirements.txt
```

### Check spaCy models
```bash
python -m spacy info pt_core_news_lg
```

### Validate spaCy installation
```bash
python -c "import spacy; nlp = spacy.load('pt_core_news_lg'); print('OK')"
```

## Troubleshooting

### Port already in use
```bash
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8000 | xargs kill -9
```

### Clear Python cache
```bash
find . -type d -name __pycache__ -exec rm -r {} +
find . -type f -name "*.pyc" -delete
```

### Reinstall package
```bash
pip uninstall package_name
pip install package_name
```

### Reset environment
```bash
deactivate
rm -rf venv
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate
pip install -r requirements.txt
```

## API Response Structure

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
    "message": "..."
  },
  "keywords": {
    "matched": [...],
    "missing": [...]
  },
  "semantic_analysis": {
    "similarity_score": 0.85,
    "top_matches": [...],
    "semantic_gaps": [...]
  },
  "entities": {
    "skills": [...],
    "companies": [...],
    "roles": [...],
    "education": [...]
  },
  "experience_analysis": {
    "years_mentioned": 7,
    "action_verbs": [...],
    "metrics": [...],
    "timeline_quality": "excellent"
  },
  "ai_insights": {
    "strengths": [...],
    "weaknesses": [...],
    "recommendations": [...],
    "missing_keywords_explanation": "..."
  },
  "format_issues": [...]
}
```

## Score Interpretation

| Score | Level | Message |
|-------|-------|---------|
| 80-100 | excellent | Excelente compatibilidade |
| 60-79 | good | Boa compatibilidade |
| 40-59 | fair | Compatibilidade moderada |
| 0-39 | poor | Baixa compatibilidade |

## Performance Tips

1. Use Docker for consistent performance
2. Allocate 4GB+ RAM
3. Use SSD storage
4. Enable GPU if available
5. Cache analysis results
6. Set proper timeout values

## Monitoring

### Check service status
```bash
curl http://localhost:8000/api/v1/health
```

### View logs (Docker)
```bash
docker-compose logs -f python-backend
```

### Check resource usage (Docker)
```bash
docker stats cvpro-python-backend
```

### Test response time
```bash
time curl -X POST http://localhost:8000/api/v1/analyze \
  -H "Content-Type: application/json" \
  -d '{"resume_text":"...","job_description":"..."}'
```

## Integration Code Snippets

### Next.js API Route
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

### React Component
```typescript
const analyzeResume = async (resumeText: string, jobDescription: string) => {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resumeText, jobDescription })
  });

  const result = await response.json();
  setAnalysisResult(result);
};
```

## File Structure

```
backend-python/
├── app/                    # Application code
│   ├── main.py            # FastAPI app
│   ├── config.py          # Settings
│   ├── models.py          # Pydantic models
│   ├── api/               # API layer
│   ├── services/          # Business logic
│   └── utils/             # Utilities
├── tests/                 # Tests
├── requirements.txt       # Dependencies
├── Dockerfile            # Docker image
├── docker-compose.yml    # Docker orchestration
├── .env.example          # Environment template
└── docs/                 # Documentation
```

## Key Services

| Service | Purpose | Technology |
|---------|---------|------------|
| NLP Service | Entity extraction, tokenization | spaCy |
| Keyword Service | Keyword extraction | RAKE-NLTK |
| Similarity Service | Semantic matching | Sentence-BERT |
| AI Service | Insights generation | Claude/GPT-4 |
| PII Service | Privacy protection | Presidio |
| Scoring Service | Score calculation | Custom |

## URLs

- **API Root**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health**: http://localhost:8000/api/v1/health

## Support

- Check logs for errors
- Verify environment variables
- Test with curl/Postman first
- Review documentation
- Check model availability

## Resources

- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [spaCy Docs](https://spacy.io/)
- [Sentence-Transformers](https://www.sbert.net/)
- [Anthropic API](https://docs.anthropic.com/)
- [Presidio](https://microsoft.github.io/presidio/)
