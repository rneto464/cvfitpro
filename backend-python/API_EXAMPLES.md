# API Examples

Real-world examples of using the ATS Analysis API.

## Using curl

### Health Check

```bash
curl http://localhost:8000/api/v1/health
```

### Analyze Resume (Basic)

```bash
curl -X POST http://localhost:8000/api/v1/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "resume_text": "Software Engineer with 5+ years of Python experience. Developed microservices using FastAPI and Docker. Led team of 3 developers. Increased performance by 40%. Skills: Python, FastAPI, Docker, PostgreSQL, React. Education: Computer Science, USP",
    "job_description": "Looking for Senior Python Developer with: 5+ years Python, FastAPI, Docker, PostgreSQL, Microservices architecture, Team leadership"
  }'
```

### Extract Keywords

```bash
curl -X POST http://localhost:8000/api/v1/extract-keywords \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Python developer with expertise in machine learning, data science, and web development using Django and Flask"
  }'
```

## Using Python requests

```python
import requests
import json

# Configuration
API_URL = "http://localhost:8000/api/v1"

# Example resume and job description
resume_text = """
João Silva
Software Engineer

EXPERIENCE:
Senior Python Developer | Tech Company | 2019 - Present
- Developed microservices architecture using FastAPI and Docker
- Led team of 3 developers in agile environment
- Implemented CI/CD pipeline with GitHub Actions
- Increased system performance by 40%
- Managed PostgreSQL database optimization

Python Developer | Startup Inc | 2017 - 2019
- Built REST APIs using Django
- Worked with React frontend team
- Deployed applications on AWS

EDUCATION:
Bachelor in Computer Science | University of São Paulo | 2017

SKILLS:
Technical: Python, FastAPI, Django, Docker, Kubernetes, PostgreSQL, Redis, React
Soft Skills: Leadership, Communication, Problem Solving
"""

job_description = """
Senior Python Developer

We are looking for an experienced Python developer with:

Required:
- 5+ years of Python development
- Strong experience with FastAPI or Django
- Docker and Kubernetes
- PostgreSQL database
- Microservices architecture
- RESTful API design

Nice to have:
- Team leadership experience
- CI/CD experience
- AWS or cloud platforms
- React knowledge

Responsibilities:
- Design and develop microservices
- Lead technical decisions
- Mentor junior developers
- Optimize system performance
"""

# Analyze resume
def analyze_resume():
    response = requests.post(
        f"{API_URL}/analyze",
        json={
            "resume_text": resume_text,
            "job_description": job_description
        }
    )

    if response.status_code == 200:
        result = response.json()
        print(f"Score: {result['score']}/100")
        print(f"Level: {result['interpretation']['level']}")
        print(f"\nSemantic Similarity: {result['semantic_analysis']['similarity_score']:.2f}")
        print(f"\nTop Strengths:")
        for strength in result['ai_insights']['strengths']:
            print(f"  - {strength}")
        print(f"\nTop Recommendations:")
        for rec in result['ai_insights']['recommendations'][:3]:
            print(f"  - {rec}")
    else:
        print(f"Error: {response.status_code}")
        print(response.json())

# Extract keywords
def extract_keywords(text):
    response = requests.post(
        f"{API_URL}/extract-keywords",
        json={"text": text}
    )

    if response.status_code == 200:
        result = response.json()
        print("Keywords:")
        for kw in result['keywords'][:10]:
            print(f"  - {kw['term']} ({kw['importance']}, score: {kw['score']})")
    else:
        print(f"Error: {response.status_code}")

if __name__ == "__main__":
    print("=== Resume Analysis ===\n")
    analyze_resume()

    print("\n\n=== Keyword Extraction ===\n")
    extract_keywords(job_description)
```

## Using JavaScript/TypeScript

```typescript
// Node.js or Next.js
async function analyzeResume() {
  const response = await fetch('http://localhost:8000/api/v1/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      resume_text: `
        Software Engineer with 5+ years experience.
        Developed Python applications using FastAPI.
        Led team of 3 developers.
        Skills: Python, FastAPI, Docker, PostgreSQL
      `,
      job_description: `
        Looking for Python Developer with:
        - 5+ years Python
        - FastAPI experience
        - Docker and containerization
        - PostgreSQL database
      `,
    }),
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const result = await response.json();

  console.log('Score:', result.score);
  console.log('Interpretation:', result.interpretation.message);
  console.log('Semantic Similarity:', result.semantic_analysis.similarity_score);

  console.log('\nMatched Keywords:');
  result.keywords.matched.slice(0, 5).forEach((kw: any) => {
    console.log(`  - ${kw.term} (${kw.importance})`);
  });

  console.log('\nMissing Keywords:');
  result.keywords.missing.slice(0, 5).forEach((kw: any) => {
    console.log(`  - ${kw.term} (${kw.importance})`);
  });

  console.log('\nAI Insights - Strengths:');
  result.ai_insights.strengths.forEach((s: string) => {
    console.log(`  - ${s}`);
  });

  console.log('\nAI Insights - Recommendations:');
  result.ai_insights.recommendations.slice(0, 3).forEach((r: string) => {
    console.log(`  - ${r}`);
  });
}

analyzeResume().catch(console.error);
```

## Response Examples

### Excellent Match (Score: 85+)

```json
{
  "score": 87,
  "score_breakdown": {
    "semantic_similarity": 38,
    "keyword_match": 28,
    "experience": 13,
    "format": 14
  },
  "interpretation": {
    "level": "excellent",
    "message": "Excelente compatibilidade com a vaga!"
  },
  "languages": {
    "resume": "en",
    "job": "en",
    "match": true
  },
  "semantic_analysis": {
    "similarity_score": 0.856,
    "top_matches": [
      "microservices architecture",
      "python development",
      "docker containers"
    ],
    "semantic_gaps": [
      "kubernetes orchestration"
    ]
  },
  "ai_insights": {
    "strengths": [
      "Strong alignment with required Python and FastAPI experience",
      "Demonstrated leadership in team management",
      "Quantifiable achievements (40% performance improvement)"
    ],
    "recommendations": [
      "Add Kubernetes experience if applicable",
      "Expand on cloud platform experience (AWS/Azure)",
      "Include specific project examples"
    ]
  }
}
```

### Fair Match (Score: 50-60)

```json
{
  "score": 55,
  "score_breakdown": {
    "semantic_similarity": 22,
    "keyword_match": 18,
    "experience": 9,
    "format": 12
  },
  "interpretation": {
    "level": "fair",
    "message": "Compatibilidade moderada. Recomendamos otimizar seu currículo."
  },
  "ai_insights": {
    "strengths": [
      "Some relevant technical skills present"
    ],
    "weaknesses": [
      "Low keyword match with job requirements",
      "Missing several critical technical skills",
      "Limited quantifiable achievements"
    ],
    "recommendations": [
      "Add missing keywords: FastAPI, Docker, Kubernetes",
      "Include specific metrics and achievements",
      "Restructure resume to match job requirements",
      "Add years of experience for each skill",
      "Use action verbs to describe accomplishments"
    ]
  }
}
```

### Language Mismatch (Score capped at 20)

```json
{
  "score": 20,
  "score_breakdown": {
    "semantic_similarity": 15,
    "keyword_match": 3,
    "experience": 1,
    "format": 1
  },
  "interpretation": {
    "level": "poor",
    "message": "Baixa compatibilidade. Considere adaptar seu currículo."
  },
  "languages": {
    "resume": "pt",
    "job": "en",
    "match": false
  },
  "ai_insights": {
    "weaknesses": [
      "CRITICAL: Resume and job description are in different languages"
    ],
    "recommendations": [
      "PRIORITY: Translate your resume to English to match the job posting",
      "After translation, reanalyze to get accurate keyword matching"
    ]
  }
}
```

## Testing Different Scenarios

### Test Portuguese Resume

```python
resume_pt = """
João Silva
Desenvolvedor de Software

EXPERIÊNCIA:
Desenvolvedor Python Sênior | Empresa Tech | 2019 - Presente
- Desenvolveu arquitetura de microsserviços usando FastAPI e Docker
- Liderou equipe de 3 desenvolvedores
- Implementou pipeline CI/CD
- Aumentou performance do sistema em 40%

EDUCAÇÃO:
Bacharelado em Ciência da Computação | USP | 2017

HABILIDADES:
Python, FastAPI, Docker, PostgreSQL, React
"""

job_pt = """
Desenvolvedor Python Sênior

Procuramos desenvolvedor com:
- 5+ anos de Python
- FastAPI ou Django
- Docker e Kubernetes
- PostgreSQL
- Arquitetura de microsserviços
"""
```

### Test Spanish Resume

```python
resume_es = """
Juan Silva
Ingeniero de Software

EXPERIENCIA:
Desarrollador Python Senior | Tech Company | 2019 - Presente
- Desarrolló arquitectura de microservicios usando FastAPI y Docker
- Dirigió equipo de 3 desarrolladores
- Implementó pipeline CI/CD
- Aumentó rendimiento del sistema en 40%

EDUCACIÓN:
Licenciatura en Ciencias de la Computación | Universidad | 2017

HABILIDADES:
Python, FastAPI, Docker, PostgreSQL, React
"""
```

### Test Edge Cases

```python
# Very short resume (should fail validation)
short_resume = "Python developer"

# Very long resume (should work but get format penalty)
long_resume = "..." * 10000  # 30k+ characters

# Resume with special characters
special_resume = """
Name: José Müller
Email: jose@example.com
Skills: Python/Java/C++/C#
Experience: 5+ years
"""
```

## Error Handling Examples

```python
import requests

def analyze_with_error_handling(resume_text, job_description):
    try:
        response = requests.post(
            "http://localhost:8000/api/v1/analyze",
            json={
                "resume_text": resume_text,
                "job_description": job_description
            },
            timeout=60  # 60 second timeout
        )

        response.raise_for_status()
        return response.json()

    except requests.exceptions.Timeout:
        print("Error: Request timed out (analysis takes 5-10 seconds)")
        return None

    except requests.exceptions.ConnectionError:
        print("Error: Cannot connect to backend. Is it running?")
        return None

    except requests.exceptions.HTTPError as e:
        if response.status_code == 400:
            print(f"Error: Invalid input - {response.json()['detail']}")
        elif response.status_code == 500:
            print(f"Error: Server error - {response.json()['detail']}")
        else:
            print(f"Error: HTTP {response.status_code}")
        return None

    except Exception as e:
        print(f"Unexpected error: {e}")
        return None
```

## Batch Processing Example

```python
import requests
import concurrent.futures
import time

def analyze_resume(resume_text, job_description):
    """Analyze single resume"""
    response = requests.post(
        "http://localhost:8000/api/v1/analyze",
        json={
            "resume_text": resume_text,
            "job_description": job_description
        }
    )
    return response.json() if response.status_code == 200 else None

def batch_analyze(resumes, job_description, max_workers=3):
    """Analyze multiple resumes in parallel"""
    results = []

    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        futures = [
            executor.submit(analyze_resume, resume, job_description)
            for resume in resumes
        ]

        for i, future in enumerate(concurrent.futures.as_completed(futures)):
            try:
                result = future.result()
                if result:
                    results.append({
                        "index": i,
                        "score": result["score"],
                        "interpretation": result["interpretation"]["level"]
                    })
                    print(f"Resume {i+1}: {result['score']}/100 ({result['interpretation']['level']})")
            except Exception as e:
                print(f"Resume {i+1} failed: {e}")

    return results

# Example usage
resumes = [resume1, resume2, resume3]  # List of resume texts
job_desc = "..."  # Single job description

results = batch_analyze(resumes, job_desc)
print(f"\nProcessed {len(results)} resumes")
```

Perfect! Now you have complete examples for using the API.
