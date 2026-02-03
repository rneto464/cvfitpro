/**
 * Python Backend API Client
 * Handles communication with FastAPI backend for AI-powered analysis
 */

const PYTHON_BACKEND_URL = process.env.PYTHON_BACKEND_URL || process.env.NEXT_PUBLIC_PYTHON_BACKEND_URL || 'http://localhost:8000';

export interface PythonAnalysisRequest {
  resume_text: string;
  job_description: string;
  language?: 'pt' | 'en' | 'es';
}

export interface PythonAnalysisResponse {
  score: number;
  score_breakdown: {
    keyword_match: number; // 0-100 (combines semantic + keywords)
    experience: number; // 0-100
    format: number; // 0-100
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
      importance: string;
      resume_count: number;
      job_count: number;
    }>;
    missing: Array<{
      term: string;
      importance: string;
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

export interface HealthCheckResponse {
  status: string;
  version: string;
  models_loaded: {
    [key: string]: boolean;
  };
}

class PythonBackendClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = PYTHON_BACKEND_URL;
  }

  /**
   * Check if backend is healthy and ready
   */
  async healthCheck(): Promise<HealthCheckResponse> {
    const response = await fetch(`${this.baseUrl}/api/v1/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Health check failed: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Analyze resume with Python backend (AI-powered)
   */
  async analyzeResume(
    resumeText: string,
    jobDescription: string,
    language?: 'pt' | 'en' | 'es'
  ): Promise<PythonAnalysisResponse> {
    const payload: PythonAnalysisRequest = {
      resume_text: resumeText,
      job_description: jobDescription,
    };

    if (language) {
      payload.language = language;
    }

    const response = await fetch(`${this.baseUrl}/api/v1/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.detail || `Analysis failed: ${response.statusText}`
      );
    }

    return response.json();
  }

  /**
   * Check if Python backend is available
   */
  async isAvailable(): Promise<boolean> {
    try {
      await this.healthCheck();
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const pythonBackend = new PythonBackendClient();

/**
 * Helper to check if we should use Python backend
 */
export async function shouldUsePythonBackend(): Promise<boolean> {
  // Check if backend URL is configured
  if (!PYTHON_BACKEND_URL) {
    return false;
  }

  // Check if backend is available
  return await pythonBackend.isAvailable();
}
