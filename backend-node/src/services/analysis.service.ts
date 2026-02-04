import axios from 'axios';
import { ResumeData, Experience, Education } from '../interfaces/resume.interface';

export class AnalysisService {
  private readonly pythonApiUrl = 'http://localhost:8000/api/v1';

  /**
   * Analyzes text and returns structured data for the resume PDF.
   * Integrates with Python Backend for advanced analysis.
   * 
   * @param text The raw text extracted from the PDF
   * @param jobDescription Optional job description for optimization
   * @returns Structured data object conforming to ResumeData interface
   */
  async analyze(text: string, jobDescription?: string): Promise<ResumeData> {
    // 1. Parse the raw text into a structured format using heuristics
    let resumeData = this.parseResume(text);

    // 2. If job description is provided, call Python API for analysis and optimization
    if (jobDescription) {
      try {
        const response = await axios.post(`${this.pythonApiUrl}/analyze`, {
          resume_text: text,
          job_description: jobDescription
        });

        const analysisResult = response.data;
        
        // Enhance resume data with analysis results
        resumeData = this.enhanceResumeData(resumeData, analysisResult);
        
      } catch (error) {
        console.error('Error calling Python API:', error);
        // Fallback: Continue with parsed data only, maybe add a warning note
        resumeData.summary += "\n\n(Nota: Não foi possível conectar ao serviço de análise avançada no momento.)";
      }
    }

    return resumeData;
  }

  private parseResume(text: string): ResumeData {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    
    // Heuristic: Name is usually the first non-empty line
    const fullName = lines.length > 0 ? lines[0] : "Candidato";
    
    // Heuristic: Extract email and phone
    const emailRegex = /[\w.-]+@[\w.-]+\.\w+/;
    const phoneRegex = /(\(?\d{2}\)?\s?)?9?\d{4}-?\d{4}/;
    const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/g;

    const emailMatch = text.match(emailRegex);
    const phoneMatch = text.match(phoneRegex);
    const urls = text.match(urlRegex) || [];

    const email = emailMatch ? emailMatch[0] : undefined;
    const phone = phoneMatch ? phoneMatch[0] : undefined;
    
    // Try to categorize URLs
    let linkedin = urls.find(u => u.includes('linkedin')) || undefined;
    let github = urls.find(u => u.includes('github')) || undefined;
    let website = urls.find(u => !u.includes('linkedin') && !u.includes('github')) || undefined;

    // Split text into sections based on common keywords
    const sections = this.splitIntoSections(text);

    // Parse specific sections
    const education = this.parseEducation(sections.education);
    const experience = this.parseExperience(sections.experience);
    const skills = this.parseSkills(sections.skills);

    // Use summary section or first few lines if not found
    let summary = sections.summary;
    if (!summary && lines.length > 1) {
       // Take lines after name until we hit a section header or email/phone
       summary = lines.slice(1, 5).join(' '); 
    }

    return {
      fullName,
      email,
      phone,
      linkedin,
      github,
      website,
      summary: summary || "Resumo Profissional",
      education,
      experience,
      skills
    };
  }

  private splitIntoSections(text: string): { [key: string]: string } {
    const sections: { [key: string]: string } = {
      summary: '',
      experience: '',
      education: '',
      skills: ''
    };

    const textLower = text.toLowerCase();
    
    // Keywords to identify section starts
    const markers = {
      experience: ['experiência', 'experience', 'histórico profissional', 'work history'],
      education: ['educação', 'education', 'formação', 'academic'],
      skills: ['habilidades', 'skills', 'competências', 'tecnologias'],
      summary: ['resumo', 'summary', 'perfil', 'profile', 'sobre']
    };

    // Find indices of sections
    const indices: { key: string, index: number }[] = [];
    
    for (const [key, keywords] of Object.entries(markers)) {
      for (const keyword of keywords) {
        const idx = textLower.indexOf(keyword);
        if (idx !== -1) {
          indices.push({ key, index: idx });
          break; // Found the section, move to next key
        }
      }
    }

    // Sort indices
    indices.sort((a, b) => a.index - b.index);

    // Extract content
    for (let i = 0; i < indices.length; i++) {
      const current = indices[i];
      const next = indices[i + 1];
      const end = next ? next.index : text.length;
      
      // Get substring and remove the header line itself (roughly)
      let content = text.substring(current.index, end).trim();
      const firstLineBreak = content.indexOf('\n');
      if (firstLineBreak !== -1) {
        content = content.substring(firstLineBreak).trim();
      }
      
      sections[current.key] = content;
    }

    return sections;
  }

  private parseExperience(text: string): Experience[] {
    if (!text) return [];
    
    // Very basic parsing: treat paragraphs as experiences
    // In a real parser, we'd look for date patterns and company names
    const blocks = text.split(/\n\s*\n/); // Split by double newlines
    
    return blocks.map(block => {
        const lines = block.split('\n').map(l => l.trim()).filter(l => l);
        if (lines.length === 0) return null;

        // Guessing structure: 
        // Line 1: Company/Role
        // Line 2: Date?
        // Rest: Description
        
        return {
            company: lines[0] || "Empresa",
            role: lines.length > 1 ? lines[1] : "Cargo",
            startDate: "", // Hard to extract reliably without complex regex
            endDate: "",
            description: lines.slice(2).join(' '),
            highlights: []
        };
    }).filter(e => e !== null) as Experience[];
  }

  private parseEducation(text: string): Education[] {
    if (!text) return [];
    
    const blocks = text.split(/\n\s*\n/);
    
    return blocks.map(block => {
        const lines = block.split('\n').map(l => l.trim()).filter(l => l);
        if (lines.length === 0) return null;

        return {
            school: lines[0] || "Instituição",
            degree: lines.length > 1 ? lines[1] : "Curso",
            status_or_date: lines.length > 2 ? lines[2] : ""
        };
    }).filter(e => e !== null) as Education[];
  }

  private parseSkills(text: string): string[] {
    if (!text) return [];
    // Split by commas, bullets, or newlines
    return text.split(/[,•\n]/)
        .map(s => s.trim())
        .filter(s => s.length > 1 && s.length < 50); // Filter noise
  }

  private enhanceResumeData(data: ResumeData, analysisResult: any): ResumeData {
    // Add AI Insights to Summary
    if (analysisResult.ai_insights && analysisResult.ai_insights.length > 0) {
        data.summary += "\n\n--- Análise de Otimização (IA) ---\n";
        // Check if ai_insights is a string or list
        if (Array.isArray(analysisResult.ai_insights)) {
            data.summary += analysisResult.ai_insights.join('\n');
        } else if (typeof analysisResult.ai_insights === 'object') {
             // Handle structured insights (strengths, weaknesses)
             if (analysisResult.ai_insights.strengths) {
                 data.summary += "Pontos Fortes: " + analysisResult.ai_insights.strengths.join(', ') + "\n";
             }
             if (analysisResult.ai_insights.recommendations) {
                 data.summary += "Recomendações: " + analysisResult.ai_insights.recommendations.join(', ') + "\n";
             }
        } else {
            data.summary += String(analysisResult.ai_insights);
        }
    }

    // Add Missing Keywords to Skills
    if (analysisResult.keywords && analysisResult.keywords.missing) {
        const missing = analysisResult.keywords.missing.map((k: any) => k.term || k);
        // Add unique missing keywords
        const newSkills = missing.filter((k: string) => !data.skills.includes(k));
        if (newSkills.length > 0) {
            data.skills.push(...newSkills);
            // Optionally add a note in summary about added skills
            // data.summary += `\n\nPalavras-chave sugeridas adicionadas às habilidades: ${newSkills.join(', ')}`;
        }
    }

    return data;
  }
}
