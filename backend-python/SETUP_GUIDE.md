# Complete Setup Guide

Step-by-step guide to set up the Python ATS backend.

## Quick Start (5 minutes)

```bash
# 1. Navigate to directory
cd backend-python

# 2. Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# 3. Install dependencies
pip install -r requirements.txt

# 4. Download spaCy models (this takes a few minutes)
python -m spacy download pt_core_news_lg
python -m spacy download en_core_web_lg
python -m spacy download es_core_news_lg

# 5. Create .env file
copy .env.example .env  # Windows
# cp .env.example .env  # Linux/Mac

# 6. Edit .env and add your API key
# ANTHROPIC_API_KEY=sk-ant-api03-...

# 7. Run the server
uvicorn app.main:app --reload
```

Visit http://localhost:8000/docs to see the API documentation.

## Detailed Setup

### 1. Prerequisites

Before starting, ensure you have:

- **Python 3.11+** installed
  ```bash
  python --version
  ```

- **4GB+ RAM** available (for NLP models)

- **API Key** from Anthropic or OpenAI
  - Get Anthropic key: https://console.anthropic.com/
  - Get OpenAI key: https://platform.openai.com/api-keys

### 2. Virtual Environment

Create isolated Python environment:

**Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**Linux/Mac:**
```bash
python3 -m venv venv
source venv/bin/activate
```

You should see `(venv)` in your terminal prompt.

### 3. Install Python Packages

```bash
# Upgrade pip
pip install --upgrade pip

# Install dependencies
pip install -r requirements.txt
```

This installs:
- FastAPI (web framework)
- spaCy (NLP)
- Sentence-Transformers (embeddings)
- RAKE-NLTK (keyword extraction)
- Anthropic/OpenAI (AI)
- Presidio (PII detection)
- scikit-learn (ML utilities)

### 4. Download spaCy Models

Download language models (this takes 5-10 minutes):

```bash
# Portuguese (large model ~500MB)
python -m spacy download pt_core_news_lg

# English (large model ~500MB)
python -m spacy download en_core_web_lg

# Spanish (large model ~500MB)
python -m spacy download es_core_news_lg
```

**Note**: If you encounter memory issues, use smaller models:
```bash
python -m spacy download pt_core_news_sm
python -m spacy download en_core_web_sm
python -m spacy download es_core_news_sm
```

Then update `.env`:
```env
SPACY_MODEL_PT=pt_core_news_sm
SPACY_MODEL_EN=en_core_web_sm
SPACY_MODEL_ES=es_core_news_sm
```

### 5. Configure Environment

Create `.env` file:

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
# REQUIRED: Add your API key
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here

# Optional: OpenAI as fallback
OPENAI_API_KEY=sk-your-key-here
AI_PROVIDER=anthropic

# REQUIRED: CORS origins (add your frontend URL)
CORS_ORIGINS=http://localhost:3000,http://localhost:3001

# Optional: Model configuration
SPACY_MODEL_PT=pt_core_news_lg
SPACY_MODEL_EN=en_core_web_lg
SPACY_MODEL_ES=es_core_news_lg
SENTENCE_TRANSFORMER_MODEL=paraphrase-multilingual-MiniLM-L12-v2

# Optional: Performance settings
LOG_LEVEL=INFO
MAX_WORKERS=4
REQUEST_TIMEOUT=30
```

### 6. Run the Server

**Development mode** (with auto-reload):
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Production mode**:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### 7. Verify Installation

Open browser and visit:

- **API Root**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/api/v1/health

Expected health check response:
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

## Docker Setup (Alternative)

If you prefer Docker:

### 1. Install Docker

Download from https://www.docker.com/

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your API keys
```

### 3. Build and Run

```bash
# Build image
docker-compose build

# Run in background
docker-compose up -d

# View logs
docker-compose logs -f python-backend

# Stop
docker-compose down
```

### 4. Access API

Same URLs as local setup:
- http://localhost:8000
- http://localhost:8000/docs

## Testing

Run tests to verify everything works:

```bash
# Install test dependencies
pip install pytest pytest-asyncio pytest-cov

# Run all tests
pytest

# Run with coverage
pytest --cov=app --cov-report=html

# View coverage report
# Open htmlcov/index.html in browser
```

## Common Issues

### Issue: "Command 'python' not found"

**Solution**: Use `python3` instead of `python`

```bash
python3 -m venv venv
python3 -m pip install -r requirements.txt
```

### Issue: "No module named 'pt_core_news_lg'"

**Solution**: Download the spaCy model

```bash
python -m spacy download pt_core_news_lg
```

### Issue: "ANTHROPIC_API_KEY not set"

**Solution**: Add key to `.env` file

```env
ANTHROPIC_API_KEY=sk-ant-api03-your-actual-key-here
```

### Issue: Memory error when loading models

**Solution**: Use smaller spaCy models

```bash
python -m spacy download pt_core_news_sm
python -m spacy download en_core_web_sm
python -m spacy download es_core_news_sm
```

Update `.env`:
```env
SPACY_MODEL_PT=pt_core_news_sm
SPACY_MODEL_EN=en_core_web_sm
SPACY_MODEL_ES=es_core_news_sm
```

### Issue: CORS error from frontend

**Solution**: Add frontend URL to CORS_ORIGINS in `.env`

```env
CORS_ORIGINS=http://localhost:3000,http://localhost:3001,https://yourdomain.com
```

### Issue: Slow first request

**Solution**: This is normal. Models load on first request (takes 10-20 seconds). Subsequent requests are fast (2-5 seconds).

## Next Steps

1. **Test the API** using the interactive docs at http://localhost:8000/docs

2. **Integrate with frontend** (see FRONTEND_INTEGRATION.md)

3. **Monitor logs** for any errors or warnings

4. **Optimize** based on your needs:
   - Use smaller models for faster responses
   - Add caching for frequent queries
   - Scale horizontally with load balancer

## Production Deployment

For production deployment, see:

- **Railway**: https://railway.app/
- **Render**: https://render.com/
- **AWS ECS**: https://aws.amazon.com/ecs/
- **Google Cloud Run**: https://cloud.google.com/run

All platforms support Docker deployment.

## Support

If you encounter issues:

1. Check logs: `docker-compose logs python-backend`
2. Verify environment variables: Check `.env` file
3. Test health endpoint: `curl http://localhost:8000/api/v1/health`
4. Check Python version: `python --version` (should be 3.11+)
5. Verify models: Try loading spaCy model in Python REPL

## Performance Tips

1. **Use Docker** for consistent performance
2. **Allocate sufficient RAM** (4GB minimum)
3. **Use SSD** for faster model loading
4. **Enable GPU** if available (requires CUDA setup)
5. **Cache results** for repeated queries
6. **Monitor response times** and adjust timeout settings

Congratulations! Your Python ATS backend is now running.
