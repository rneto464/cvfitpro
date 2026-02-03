/**
 * Score Breakdown Component Tests
 * Verifies the interactive score breakdown feature works correctly
 */

import { describe, it, expect } from '@jest/globals';
import {
  getKeywordsBreakdown,
  getExperienceBreakdown,
  getSkillsBreakdown,
  getFormatBreakdown,
  getCategoryName,
  type ScoreBreakdownDetail
} from '@/lib/utils/score-breakdown';
import type { AnalysisResult } from '@/lib/ats/analyzer';

// Mock analysis result for testing
const mockAnalysisResult: Partial<AnalysisResult> = {
  score: 75,
  scoreBreakdown: {
    keywords: 28,
    experience: 15,
    skills: 18,
    format: 14,
    total: 75
  },
  keyword_analysis: {
    matches: [
      { term: 'Python', importance: 'high' as const, category: 'technical' as const },
      { term: 'React', importance: 'high' as const, category: 'technical' as const },
      { term: 'Docker', importance: 'high' as const, category: 'technical' as const },
      { term: 'Git', importance: 'medium' as const, category: 'technical' as const },
      { term: 'Agile', importance: 'medium' as const, category: 'soft' as const },
      { term: 'TypeScript', importance: 'medium' as const, category: 'technical' as const },
      { term: 'Leadership', importance: 'low' as const, category: 'soft' as const },
    ],
    missing: [
      { term: 'Kubernetes', importance: 'high' as const, category: 'technical' as const },
      { term: 'AWS', importance: 'high' as const, category: 'technical' as const },
      { term: 'CI/CD', importance: 'medium' as const, category: 'technical' as const },
    ],
    matchRate: 70,
    total_job_keywords: 10,
    matched_count: 7,
    missing_count: 3
  },
  sections_analysis: {
    experience: {
      score: 75,
      feedback: [
        'Seção de experiência identificada',
        '3 períodos de experiência detectados',
        '8 verbos de ação encontrados',
        '5 métricas quantificáveis encontradas'
      ]
    },
    education: {
      score: 80,
      feedback: ['Seção de educação identificada', 'Grau acadêmico mencionado']
    },
    skills: {
      score: 90,
      feedback: ['7 habilidades técnicas encontradas', '2 soft skills identificadas']
    },
    format: {
      score: 70,
      feedback: ['Bullet points utilizados adequadamente', 'Tamanho ideal (450 palavras)']
    }
  },
  formatting_issues: []
};

describe('Score Breakdown Utilities', () => {
  describe('getCategoryName', () => {
    it('returns correct Portuguese names', () => {
      expect(getCategoryName('keywords')).toBe('Palavras-chave');
      expect(getCategoryName('experience')).toBe('Experiência');
      expect(getCategoryName('skills')).toBe('Habilidades');
      expect(getCategoryName('format')).toBe('Formato');
    });

    it('returns original string for unknown category', () => {
      expect(getCategoryName('unknown')).toBe('unknown');
    });
  });

  describe('getKeywordsBreakdown', () => {
    it('generates breakdown with items', () => {
      const breakdown = getKeywordsBreakdown(mockAnalysisResult as AnalysisResult);

      expect(breakdown.items).toBeDefined();
      expect(breakdown.items.length).toBeGreaterThan(0);
    });

    it('includes high importance keywords', () => {
      const breakdown = getKeywordsBreakdown(mockAnalysisResult as AnalysisResult);
      const highItem = breakdown.items.find(item =>
        item.label.includes('crítica')
      );

      expect(highItem).toBeDefined();
      expect(highItem?.color).toBe('green');
    });

    it('includes penalties for missing critical keywords', () => {
      const breakdown = getKeywordsBreakdown(mockAnalysisResult as AnalysisResult);

      expect(breakdown.penalties).toBeDefined();
      expect(breakdown.penalties!.length).toBeGreaterThan(0);
    });

    it('calculates points correctly', () => {
      const breakdown = getKeywordsBreakdown(mockAnalysisResult as AnalysisResult);
      const totalPoints = breakdown.items.reduce((sum, item) => sum + item.points, 0);

      expect(totalPoints).toBeGreaterThan(0);
      expect(totalPoints).toBeLessThanOrEqual(40); // Max keywords score
    });
  });

  describe('getExperienceBreakdown', () => {
    it('generates breakdown with items', () => {
      const breakdown = getExperienceBreakdown(mockAnalysisResult as AnalysisResult);

      expect(breakdown.items).toBeDefined();
      expect(breakdown.items.length).toBeGreaterThan(0);
    });

    it('detects date ranges', () => {
      const breakdown = getExperienceBreakdown(mockAnalysisResult as AnalysisResult);
      const dateItem = breakdown.items.find(item =>
        item.label.includes('Períodos')
      );

      expect(dateItem).toBeDefined();
    });

    it('detects action verbs', () => {
      const breakdown = getExperienceBreakdown(mockAnalysisResult as AnalysisResult);
      const verbsItem = breakdown.items.find(item =>
        item.label.includes('Verbos')
      );

      expect(verbsItem).toBeDefined();
    });

    it('detects metrics', () => {
      const breakdown = getExperienceBreakdown(mockAnalysisResult as AnalysisResult);
      const metricsItem = breakdown.items.find(item =>
        item.label.includes('quantificáveis')
      );

      expect(metricsItem).toBeDefined();
    });
  });

  describe('getSkillsBreakdown', () => {
    it('generates breakdown with items', () => {
      const breakdown = getSkillsBreakdown(mockAnalysisResult as AnalysisResult);

      expect(breakdown.items).toBeDefined();
      expect(breakdown.items.length).toBeGreaterThan(0);
    });

    it('separates technical and soft skills', () => {
      const breakdown = getSkillsBreakdown(mockAnalysisResult as AnalysisResult);

      const technicalItem = breakdown.items.find(item =>
        item.label.includes('técnica')
      );
      const softItem = breakdown.items.find(item =>
        item.label.includes('soft')
      );

      expect(technicalItem).toBeDefined();
      expect(softItem).toBeDefined();
    });
  });

  describe('getFormatBreakdown', () => {
    it('generates breakdown with items', () => {
      const breakdown = getFormatBreakdown(mockAnalysisResult as AnalysisResult);

      expect(breakdown.items).toBeDefined();
      expect(breakdown.items.length).toBeGreaterThan(0);
    });

    it('checks for bullet points', () => {
      const breakdown = getFormatBreakdown(mockAnalysisResult as AnalysisResult);
      const bulletsItem = breakdown.items.find(item =>
        item.label.includes('Bullet')
      );

      expect(bulletsItem).toBeDefined();
    });

    it('checks document length', () => {
      const breakdown = getFormatBreakdown(mockAnalysisResult as AnalysisResult);
      const lengthItem = breakdown.items.find(item =>
        item.label.includes('Tamanho')
      );

      expect(lengthItem).toBeDefined();
    });
  });

  describe('ScoreBreakdownDetail Structure', () => {
    it('has valid structure for all categories', () => {
      const breakdowns = [
        getKeywordsBreakdown(mockAnalysisResult as AnalysisResult),
        getExperienceBreakdown(mockAnalysisResult as AnalysisResult),
        getSkillsBreakdown(mockAnalysisResult as AnalysisResult),
        getFormatBreakdown(mockAnalysisResult as AnalysisResult),
      ];

      breakdowns.forEach(breakdown => {
        expect(breakdown.items).toBeInstanceOf(Array);

        breakdown.items.forEach(item => {
          expect(item.label).toBeDefined();
          expect(typeof item.points).toBe('number');

          if (item.color) {
            expect(['green', 'amber', 'blue', 'red']).toContain(item.color);
          }
        });

        if (breakdown.penalties) {
          breakdown.penalties.forEach(penalty => {
            expect(penalty.label).toBeDefined();
            expect(penalty.reason).toBeDefined();
            expect(typeof penalty.points).toBe('number');
          });
        }

        if (breakdown.bonuses) {
          breakdown.bonuses.forEach(bonus => {
            expect(bonus.label).toBeDefined();
            expect(bonus.reason).toBeDefined();
            expect(typeof bonus.points).toBe('number');
          });
        }
      });
    });
  });
});

// Type checking test
describe('TypeScript Type Safety', () => {
  it('enforces correct ScoreBreakdownDetail structure', () => {
    const validBreakdown: ScoreBreakdownDetail = {
      items: [
        {
          label: 'Test Item',
          points: 10,
          color: 'green',
          details: 'Test details'
        }
      ],
      penalties: [
        {
          label: 'Test Penalty',
          points: 5,
          reason: 'Test reason'
        }
      ],
      bonuses: [
        {
          label: 'Test Bonus',
          points: 2,
          reason: 'Test bonus reason'
        }
      ]
    };

    expect(validBreakdown.items).toHaveLength(1);
    expect(validBreakdown.penalties).toHaveLength(1);
    expect(validBreakdown.bonuses).toHaveLength(1);
  });
});
