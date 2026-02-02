# System Architecture

Complete architecture overview of the ATS Resume Analysis Backend.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Next.js Frontend                         │
│                    (TypeScript + React)                          │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTP POST
                         │ /api/analyze
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     FastAPI Backend (Python)                     │
│                                                                   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────┐ │
│  │   API      │  │   NLP      │  │  Keyword   │  │    AI     │ │
│  │  Routes    │→ │  Service   │→ │  Service   │→ │  Service  │ │
│  └────────────┘  └────────────┘  └────────────┘  └───────────┘ │
│                                                                   │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌───────────┐ │
│  │Similarity  │  │    PII     │  │  Scoring   │  │   Text    │ │
│  │  Service   │  │  Service   │  │  Service   │  │Processing │ │
│  └────────────┘  └────────────┘  └────────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────────┘
                         │
                         │ Loads Models
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                         ML Models                                │
│                                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │   spaCy     │  │   RAKE      │  │Sentence-BERT│             │
│  │   (NLP)     │  │ (Keywords)  │  │ (Embeddings)│             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
│                                                                   │
│  ┌─────────────┐                                                 │
│  │  Presidio   │                                                 │
│  │    (PII)    │                                                 │
│  └─────────────┘                                                 │
└─────────────────────────────────────────────────────────────────┘
                         │
                         │ API Calls
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                      External AI APIs                            │
│                                                                   │
│  ┌─────────────────┐         ┌─────────────────┐                │
│  │ Anthropic Claude│   OR    │   OpenAI GPT    │                │
│  │   (Primary)     │         │   (Fallback)    │                │
│  └─────────────────┘         └─────────────────┘                │
└─────────────────────────────────────────────────────────────────┘
```

## Component Architecture

### 1. API Layer (`app/api/`)

**Responsibilities:**
- HTTP request/response handling
- Input validation (Pydantic)
- Error handling and formatting
- CORS management

**Key Files:**
- `routes.py`: API endpoints
- `dependencies.py`: Shared utilities

**Flow:**
```
Request → Validation → Service Orchestration → Response Formatting
```

### 2. Service Layer (`app/services/`)

Each service is independent and focused on a specific task:

#### a) NLP Service (`nlp_service.py`)
**Uses:** spaCy (pt_core_news_lg, en_core_web_lg, es_core_news_lg)

**Features:**
- Named Entity Recognition (NER)
- Part-of-Speech (POS) tagging
- Dependency parsing
- Entity extraction (skills, companies, roles)
- Action verb identification

**Models Loaded:**
- Portuguese: `pt_core_news_lg` (~500MB)
- English: `en_core_web_lg` (~500MB)
- Spanish: `es_core_news_lg` (~500MB)

#### b) Keyword Service (`keyword_service.py`)
**Uses:** RAKE-NLTK

**Features:**
- Automatic keyword extraction
- No hardcoded patterns
- Language-aware (PT/EN/ES)
- Importance ranking
- Keyword categorization

**Algorithm:**
- RAKE (Rapid Automatic Keyword Extraction)
- Frequency-based scoring
- Technical term pattern matching

#### c) Similarity Service (`similarity_service.py`)
**Uses:** Sentence-BERT (paraphrase-multilingual-MiniLM-L12-v2)

**Features:**
- Semantic similarity calculation
- Context-aware matching
- Synonym understanding
- Semantic gap identification

**Model:**
- Multilingual support
- 384-dimensional embeddings
- Cosine similarity measurement

#### d) AI Service (`ai_service.py`)
**Uses:** Anthropic Claude / OpenAI GPT-4

**Features:**
- Interpretable insights generation
- Specific recommendations
- Context-aware explanations
- Structured JSON output

**Providers:**
- Primary: Claude 3.5 Sonnet
- Fallback: GPT-4 Turbo
- Local fallback: Rule-based

#### e) PII Service (`pii_service.py`)
**Uses:** Presidio Analyzer/Anonymizer

**Features:**
- PII detection (email, phone, SSN, etc.)
- PII anonymization
- LGPD/GDPR compliance
- Multilingual support

**Protected Data:**
- Phone numbers
- Email addresses
- Credit cards
- Social security numbers
- IP addresses

#### f) Scoring Service (`scoring_service.py`)
**Uses:** Custom algorithms + utilities

**Features:**
- Multi-factor scoring
- Weighted calculations
- Experience analysis
- Format assessment

**Scoring Components:**
- Semantic Similarity: 40 points
- Keyword Match: 30 points
- Experience: 15 points
- Format: 15 points

### 3. Utility Layer (`app/utils/`)

#### a) Text Processing (`text_processing.py`)
- Normalization
- Accent removal
- Metrics extraction
- Section detection
- Word counting

#### b) Language Detection (`language_detection.py`)
- Auto-detect language (PT/EN/ES)
- Language compatibility checking
- spaCy model selection

### 4. Configuration (`app/config.py`)

**Uses:** Pydantic Settings

**Manages:**
- Environment variables
- API keys
- Model paths
- CORS settings
- Performance tuning

## Data Flow

### Complete Analysis Pipeline

```
1. REQUEST RECEIVED
   ├─ Validate input (Pydantic)
   ├─ Check text length
   └─ Extract language hint

2. LANGUAGE DETECTION
   ├─ Detect resume language
   ├─ Detect job language
   └─ Check compatibility

3. PII CHECK (Optional)
   ├─ Scan for sensitive PII
   └─ Log warning if found

4. TEXT PREPROCESSING
   ├─ Normalize whitespace
   ├─ Remove extra characters
   └─ Prepare for NLP

5. SEMANTIC ANALYSIS
   ├─ Generate embeddings (Sentence-BERT)
   ├─ Calculate cosine similarity
   └─ Score: 0-1 (converted to 0-40 points)

6. KEYWORD EXTRACTION
   ├─ Extract resume keywords (RAKE)
   ├─ Extract job keywords (RAKE)
   ├─ Extract technical terms (patterns)
   └─ Rank by importance

7. KEYWORD MATCHING
   ├─ Match keywords (fuzzy + exact)
   ├─ Calculate match rate
   ├─ Identify missing keywords
   └─ Score: 0-30 points

8. SEMANTIC MATCHING
   ├─ Find semantic matches
   ├─ Identify semantic gaps
   └─ Top matches list

9. NER EXTRACTION (spaCy)
   ├─ Extract entities
   ├─ Categorize (skills, companies, roles)
   ├─ Deduplicate
   └─ Add technical skills

10. EXPERIENCE ANALYSIS
    ├─ Extract years mentioned
    ├─ Find action verbs
    ├─ Extract metrics
    ├─ Count date ranges
    ├─ Assess timeline quality
    └─ Score: 0-15 points

11. FORMAT ANALYSIS
    ├─ Detect sections
    ├─ Check structure
    ├─ Count word count
    ├─ Check contact info
    ├─ Identify issues
    └─ Score: 0-15 points

12. SCORING
    ├─ Sum component scores
    ├─ Apply language penalty if needed
    ├─ Generate interpretation
    └─ Total: 0-100 points

13. AI INSIGHTS (Async)
    ├─ Build context prompt
    ├─ Call AI API (Claude/GPT)
    ├─ Parse JSON response
    ├─ Extract insights
    └─ Fallback if API fails

14. RESPONSE ASSEMBLY
    ├─ Combine all results
    ├─ Format JSON response
    ├─ Add metadata
    └─ Return to client
```

## Model Loading Strategy

### Startup (Eager Loading)

```python
# app/main.py - lifespan event
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Load all models into memory
    nlp_service.load_models()
    similarity_service.load_model()
    pii_service.initialize()

    yield

    # Shutdown: cleanup if needed
```

**Advantages:**
- Fast subsequent requests
- Predictable memory usage
- No first-request penalty

**Memory Requirements:**
- spaCy models: ~1.5GB (3 languages)
- Sentence-BERT: ~500MB
- Presidio: ~200MB
- Total: ~2.5GB RAM

### Lazy Loading (Alternative)

For memory-constrained environments:

```python
# Load models on first use
def get_model(language):
    if language not in self.models:
        self.models[language] = spacy.load(model_name)
    return self.models[language]
```

## Performance Optimization

### 1. Model Caching
- Models loaded once at startup
- Reused across requests
- No reloading overhead

### 2. Async Operations
- AI API calls are async
- Non-blocking I/O
- Better throughput

### 3. Batch Processing
- Process keywords in batches
- Vectorize operations (NumPy)
- Efficient similarity calculations

### 4. Request Timeout
- 30-second default
- Prevents hanging requests
- Configurable per environment

### 5. Connection Pooling
- HTTP clients reuse connections
- Reduced latency
- Better resource usage

## Scalability Considerations

### Horizontal Scaling

```
Load Balancer
     │
     ├─── Backend Instance 1 (2.5GB RAM)
     ├─── Backend Instance 2 (2.5GB RAM)
     └─── Backend Instance 3 (2.5GB RAM)
```

**Requirements per instance:**
- 2-4 CPU cores
- 4GB RAM (2.5GB for models + 1.5GB overhead)
- 5-10 seconds per request

**Scaling strategy:**
- Add instances based on request volume
- ~10-20 requests/minute per instance
- Use health check for load balancer

### Vertical Scaling

**For higher throughput per instance:**
- More CPU cores → faster NLP processing
- More RAM → larger batch sizes
- GPU → 5-10x faster embeddings

### Caching Layer (Optional)

```
Redis Cache
     │
     └─── Cache analysis results
          ├─ Key: hash(resume + job_desc)
          ├─ TTL: 1 hour
          └─ Hit rate: ~30-50% for repeated queries
```

## Security Considerations

### 1. Input Validation
- Pydantic models enforce types
- Length limits (min 50-100 chars, max reasonable)
- Sanitize special characters

### 2. PII Protection
- Presidio scans for sensitive data
- Log warnings for unexpected PII
- Don't store raw resume text

### 3. API Key Security
- Environment variables only
- Never commit to git
- Rotate regularly

### 4. CORS Configuration
- Whitelist specific origins
- No wildcards in production
- Credentials handling

### 5. Rate Limiting (Recommended)
```nginx
# nginx config
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/m;

location /api/v1/analyze {
    limit_req zone=api burst=5;
    proxy_pass http://backend;
}
```

## Monitoring & Observability

### Health Checks

```
GET /api/v1/health
{
  "status": "healthy",
  "models_loaded": {...},
  "version": "1.0.0"
}
```

### Metrics to Track

1. **Request Metrics**
   - Requests per minute
   - Average response time
   - 95th percentile response time
   - Error rate

2. **Model Metrics**
   - Model load time
   - Inference time per model
   - Memory usage per model

3. **Business Metrics**
   - Average ATS score
   - Score distribution
   - Language distribution
   - Common missing keywords

### Logging

```python
# Structured logging
logger.info("Analysis started", extra={
    "resume_length": len(resume_text),
    "job_length": len(job_text),
    "language": language
})
```

### Error Tracking

**Recommended tools:**
- Sentry (error tracking)
- DataDog (APM)
- Prometheus + Grafana (metrics)

## Deployment Architecture

### Development
```
Local Machine
└─── FastAPI (uvicorn --reload)
     ├─── Hot reload enabled
     └─── Debug logging
```

### Production
```
Cloud Platform (Railway/Render/AWS)
└─── Docker Container
     ├─── Gunicorn + Uvicorn workers
     ├─── Health checks
     ├─── Resource limits
     └─── Log aggregation
```

## Technology Choices Rationale

### Why FastAPI?
- Modern async support
- Automatic API docs (OpenAPI)
- Pydantic validation
- High performance
- Great developer experience

### Why spaCy?
- Industrial-strength NLP
- Pre-trained models
- Multilingual support
- Production-ready
- Efficient memory usage

### Why Sentence-BERT?
- State-of-the-art embeddings
- Multilingual support
- Fast inference
- Good trade-off (size vs accuracy)

### Why RAKE?
- No training required
- Language agnostic
- Fast extraction
- Good baseline results

### Why Anthropic Claude?
- High-quality reasoning
- Structured output support
- Good context handling
- Reliable API

### Why Presidio?
- Microsoft-backed
- GDPR/LGPD compliant
- Multilingual
- Extensible

This architecture provides a solid foundation for production-ready ATS analysis with excellent performance, scalability, and maintainability.
