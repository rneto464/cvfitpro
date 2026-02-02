# Frontend Integration Guide

How to integrate the Python backend with your Next.js frontend.

## Overview

The Python backend replaces the TypeScript regex-based analysis with advanced NLP and AI. The API is designed to be a drop-in replacement with enhanced capabilities.

## API Endpoint

**Local Development**: `http://localhost:8000/api/v1/analyze`

**Production**: Update to your deployed backend URL

## Next.js Integration

### Option 1: Server-Side API Route (Recommended)

Create or update your Next.js API route:

**File**: `app/api/analyze/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || 'http://localhost:8000';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { resumeText, jobDescription, language } = body;

    // Validate inputs
    if (!resumeText || resumeText.length < 100) {
      return NextResponse.json(
        { error: 'Resume text must be at least 100 characters' },
        { status: 400 }
      );
    }

    if (!jobDescription || jobDescription.length < 50) {
      return NextResponse.json(
        { error: 'Job description must be at least 50 characters' },
        { status: 400 }
      );
    }

    // Call Python backend
    const response = await fetch(`${PYTHON_BACKEND_URL}/api/v1/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        resume_text: resumeText,
        job_description: jobDescription,
        language: language || undefined, // Auto-detect if not provided
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Analysis failed');
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Analysis failed' },
      { status: 500 }
    );
  }
}
```

### Option 2: Direct Client-Side Call

If you prefer client-side calls (less secure for API keys):

```typescript
// lib/api/analyze.ts
export async function analyzeResume(
  resumeText: string,
  jobDescription: string,
  language?: 'pt' | 'en' | 'es'
) {
  const response = await fetch('http://localhost:8000/api/v1/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      resume_text: resumeText,
      job_description: jobDescription,
      language,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Analysis failed');
  }

  return response.json();
}
```

## TypeScript Types

Create types for the API response:

**File**: `types/ats.ts`

```typescript
export interface ATSAnalysisResult {
  score: number;
  score_breakdown: {
    semantic_similarity: number;
    keyword_match: number;
    experience: number;
    format: number;
  };
  interpretation: {
    level: 'excellent' | 'good' | 'fair' | 'poor';
    message: string;
  };
  languages: {
    resume: string;
    job: string;
    match: boolean;
  };
  keywords: {
    matched: Array<{
      term: string;
      importance: 'high' | 'medium' | 'low';
      resume_count: number;
      job_count: number;
    }>;
    missing: Array<{
      term: string;
      importance: 'high' | 'medium' | 'low';
      context?: string;
    }>;
  };
  semantic_analysis: {
    similarity_score: number;
    top_matches: string[];
    semantic_gaps: string[];
  };
  entities: {
    skills: string[];
    companies: string[];
    roles: string[];
    education: string[];
  };
  experience_analysis: {
    years_mentioned: number | null;
    action_verbs: string[];
    metrics: string[];
    timeline_quality: string;
  };
  ai_insights: {
    strengths: string[];
    weaknesses: string[];
    recommendations: string[];
    missing_keywords_explanation: string;
  };
  format_issues: string[];
}
```

## Usage Example

### In a React Component

```typescript
'use client';

import { useState } from 'react';
import { ATSAnalysisResult } from '@/types/ats';

export function ATSAnalyzer() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ATSAnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const analyzeResume = async (resumeText: string, jobDescription: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, jobDescription }),
      });

      if (!response.ok) {
        throw new Error('Analysis failed');
      }

      const data: ATSAnalysisResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {loading && <div>Analyzing resume... This may take a few seconds.</div>}

      {error && (
        <div className="text-red-600">
          Error: {error}
        </div>
      )}

      {result && (
        <div>
          <h2>Score: {result.score}/100</h2>
          <p>{result.interpretation.message}</p>

          <div>
            <h3>Score Breakdown</h3>
            <ul>
              <li>Semantic Similarity: {result.score_breakdown.semantic_similarity}/40</li>
              <li>Keyword Match: {result.score_breakdown.keyword_match}/30</li>
              <li>Experience: {result.score_breakdown.experience}/15</li>
              <li>Format: {result.score_breakdown.format}/15</li>
            </ul>
          </div>

          <div>
            <h3>AI Insights</h3>
            <div>
              <h4>Strengths</h4>
              <ul>
                {result.ai_insights.strengths.map((strength, i) => (
                  <li key={i}>{strength}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4>Recommendations</h4>
              <ul>
                {result.ai_insights.recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <h3>Matched Keywords ({result.keywords.matched.length})</h3>
            <div className="flex flex-wrap gap-2">
              {result.keywords.matched.slice(0, 10).map((kw, i) => (
                <span
                  key={i}
                  className={`px-2 py-1 rounded ${
                    kw.importance === 'high'
                      ? 'bg-green-200'
                      : kw.importance === 'medium'
                      ? 'bg-yellow-200'
                      : 'bg-gray-200'
                  }`}
                >
                  {kw.term}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3>Missing Keywords ({result.keywords.missing.length})</h3>
            <ul>
              {result.keywords.missing.slice(0, 10).map((kw, i) => (
                <li key={i} className="text-red-600">
                  {kw.term} ({kw.importance})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
```

## Environment Variables

Add to your Next.js `.env.local`:

```env
# Python Backend URL
PYTHON_BACKEND_URL=http://localhost:8000

# Production
# PYTHON_BACKEND_URL=https://your-backend.railway.app
```

## Migration from Old TypeScript Implementation

### Before (TypeScript with Regex)

```typescript
import { analyzeResume } from '@/lib/ats/analyzer';

const result = await analyzeResume(resumeText, jobDescription);
// Returns basic regex-based analysis
```

### After (Python with NLP/AI)

```typescript
const response = await fetch('/api/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ resumeText, jobDescription }),
});

const result = await response.json();
// Returns advanced NLP + AI analysis
```

## Key Differences

### Old Response Structure

```typescript
{
  score: number;
  scoreBreakdown: { keywords, format, experience, skills };
  keyword_analysis: { matches, missing };
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}
```

### New Response Structure

```typescript
{
  score: number;
  score_breakdown: { semantic_similarity, keyword_match, experience, format };
  keywords: { matched, missing };
  semantic_analysis: { similarity_score, top_matches, semantic_gaps };
  entities: { skills, companies, roles, education };
  experience_analysis: { years_mentioned, action_verbs, metrics };
  ai_insights: { strengths, weaknesses, recommendations };
  format_issues: string[];
}
```

## Error Handling

```typescript
try {
  const response = await fetch('/api/analyze', {
    method: 'POST',
    body: JSON.stringify({ resumeText, jobDescription }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Analysis failed');
  }

  const result = await response.json();
  // Handle success

} catch (error) {
  if (error.message.includes('timeout')) {
    // Handle timeout (analysis can take 5-10 seconds)
    console.error('Analysis timed out. Try again.');
  } else if (error.message.includes('400')) {
    // Handle validation error
    console.error('Invalid input. Check resume and job description length.');
  } else {
    // Handle other errors
    console.error('Analysis failed:', error);
  }
}
```

## Loading States

```typescript
function AnalysisComponent() {
  const [state, setState] = useState<'idle' | 'analyzing' | 'complete' | 'error'>('idle');

  return (
    <>
      {state === 'analyzing' && (
        <div className="flex items-center gap-2">
          <Spinner />
          <span>Analyzing resume with AI... This may take 5-10 seconds.</span>
        </div>
      )}

      {state === 'complete' && (
        <div>Results ready!</div>
      )}

      {state === 'error' && (
        <div className="text-red-600">
          Analysis failed. Please try again.
        </div>
      )}
    </>
  );
}
```

## Performance Tips

1. **Show loading indicator** - Analysis takes 2-10 seconds
2. **Debounce requests** - Don't analyze on every keystroke
3. **Cache results** - Store analysis results to avoid re-analyzing
4. **Stream results** - For real-time updates (advanced)
5. **Handle timeouts** - Set reasonable timeout (30-60 seconds)

## Testing Integration

Test your integration:

```typescript
// Test basic connectivity
async function testBackend() {
  const response = await fetch('http://localhost:8000/api/v1/health');
  const data = await response.json();
  console.log('Backend status:', data.status);
  console.log('Models loaded:', data.models_loaded);
}

// Test analysis
async function testAnalysis() {
  const testResume = "Software Engineer with 5 years of Python experience...";
  const testJob = "Looking for Python developer with 5+ years...";

  const response = await fetch('/api/analyze', {
    method: 'POST',
    body: JSON.stringify({
      resumeText: testResume,
      jobDescription: testJob,
    }),
  });

  const result = await response.json();
  console.log('Score:', result.score);
  console.log('Insights:', result.ai_insights);
}
```

## Production Checklist

- [ ] Update `PYTHON_BACKEND_URL` to production URL
- [ ] Configure CORS origins in backend `.env`
- [ ] Add error tracking (Sentry, etc.)
- [ ] Set up monitoring for backend health
- [ ] Test with real resumes in PT/EN/ES
- [ ] Implement retry logic for failed requests
- [ ] Add loading states and progress indicators
- [ ] Cache analysis results
- [ ] Test edge cases (very long/short text)
- [ ] Verify PII is handled properly

## Support

If you encounter integration issues:

1. Check backend is running: `curl http://localhost:8000/api/v1/health`
2. Verify CORS configuration in backend `.env`
3. Check browser console for errors
4. Test with Postman/curl first
5. Review backend logs: `docker-compose logs python-backend`

Your frontend is now connected to the advanced Python NLP backend!
