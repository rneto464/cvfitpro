/**
 * Hybrid Analyzer - Uses Python backend when available, falls back to local
 * MVP Strategy: Python backend provides AI-powered deep analysis
 */

import { analyzeResume as analyzeLocal, type AnalysisResult } from './analyzer';
import { pythonBackend, shouldUsePythonBackend, type PythonAnalysisResponse } from '../api/python-backend';

/**
 * Convert Python backend response to our frontend format
 */
function convertPythonResponse(pythonResult: PythonAnalysisResponse): AnalysisResult {
  return {
    score: pythonResult.score,
    scoreBreakdown: {
      total: pythonResult.score,
      keywords: pythonResult.score_breakdown.keyword_match,
      format: pythonResult.score_breakdown.format,
      experience: pythonResult.score_breakdown.experience,
      skills: pythonResult.score_breakdown.keyword_match, // Using keyword_match as skills score
    },
    interpretation: {
      level: pythonResult.interpretation.level,
      message: pythonResult.interpretation.message,
      color: getColorForLevel(pythonResult.interpretation.level),
    },
    resume_language: pythonResult.languages.resume,
    job_language: pythonResult.languages.job,
    languages_match: pythonResult.languages.match,
    strengths: pythonResult.ai_insights.strengths,
    weaknesses: pythonResult.ai_insights.weaknesses,
    keyword_analysis: {
      totalJobKeywords: pythonResult.keywords.matched.length + pythonResult.keywords.missing.length,
      totalMatches: pythonResult.keywords.matched.length,
      matchRate: pythonResult.keywords.matched.length / (pythonResult.keywords.matched.length + pythonResult.keywords.missing.length || 1),
      matches: pythonResult.keywords.matched.map(m => ({
        term: m.term,
        importance: m.importance as 'high' | 'medium' | 'low',
        category: 'technical' as const,
        resumeCount: m.resume_count,
        jobCount: m.job_count,
      })),
      missing: pythonResult.keywords.missing.map(m => ({
        term: m.term,
        importance: m.importance as 'high' | 'medium' | 'low',
        category: 'technical' as const,
        count: 0,
      })),
    },
    missing_keywords: pythonResult.keywords.missing.map(m => m.term),
    formatting_issues: pythonResult.format_issues,
    recommendations: pythonResult.ai_insights.recommendations,
    sections_analysis: {
      experience: {
        score: pythonResult.score_breakdown.experience,
        feedback: pythonResult.experience_analysis.action_verbs.length > 0
          ? [`Encontrados ${pythonResult.experience_analysis.action_verbs.length} verbos de ação`]
          : ['Adicione mais verbos de ação para destacar suas conquistas'],
      },
      education: {
        score: 15, // Default
        feedback: pythonResult.entities.education.length > 0
          ? [`Formação: ${pythonResult.entities.education.join(', ')}`]
          : [],
      },
      skills: {
        score: pythonResult.score_breakdown.keyword_match,
        feedback: [`${pythonResult.entities.skills.length} habilidades técnicas identificadas`],
      },
      format: {
        score: pythonResult.score_breakdown.format,
        feedback: pythonResult.format_issues,
      },
    },
  };
}

function getColorForLevel(level: string): string {
  switch (level) {
    case 'excelente':
    case 'excellent': return 'green';
    case 'bom':
    case 'good': return 'blue';
    case 'regular':
    case 'fair': return 'yellow';
    case 'fraco':
    case 'poor': return 'red';
    default: return 'gray';
  }
}

/**
 * Analyze resume - automatically chooses Python backend or local fallback
 */
export async function analyzeResumeHybrid(
  resumeText: string,
  jobDescription: string
): Promise<AnalysisResult & { backend: 'python' | 'local' }> {
  
  // Try Python backend first (AI-powered, MVP strategy)
  const usePython = await shouldUsePythonBackend();
  
  if (usePython) {
    try {
      console.log('🐍 Using Python backend for AI-powered analysis...');
      const pythonResult = await pythonBackend.analyzeResume(resumeText, jobDescription);
      const convertedResult = convertPythonResponse(pythonResult);
      
      return {
        ...convertedResult,
        backend: 'python',
      };
    } catch (error) {
      console.error('Python backend failed, falling back to local:', error);
      // Fall through to local analysis
    }
  }
  
  // Fallback to local analysis
  console.log('💻 Using local analysis...');
  const localResult = await analyzeLocal(resumeText, jobDescription);
  
  return {
    ...localResult,
    backend: 'local',
  };
}
