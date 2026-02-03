export interface ATSAnalysisResult {
  score: number; // 0-100
  resume_language: string;
  job_language: string;
  languages_match: boolean;
  strengths: string[];
  weaknesses: string[];
  keyword_matches: KeywordMatch[];
  missing_keywords: string[];
  formatting_issues: string[];
  recommendations: string[];
  sections_analysis: SectionAnalysis;
}

export interface KeywordMatch {
  keyword: string;
  found: boolean;
  context?: string;
}

export interface SectionAnalysis {
  contact_info: SectionScore;
  summary: SectionScore;
  experience: SectionScore;
  education: SectionScore;
  skills: SectionScore;
  formatting: SectionScore;
}

export interface SectionScore {
  score: number; // 0-100
  feedback: string;
  suggestions: string[];
}

export interface OptimizationRequest {
  type: "for-job" | "general";
  resume_file: File;
  job_description?: string;
  include_cover_letter: boolean;
  export_languages: string[];
}

export interface OptimizationResult {
  optimized_resume: string; // Markdown
  cover_letter?: string; // Markdown
  changes_summary: string[];
  credits_used: number;
}

export interface CostBreakdown {
  base_cost: number;
  languages_cost: number;
  cover_letter_cost: number;
  total: number;
}
