// tests/scoring.unit.test.js
import { describe, it, expect } from 'vitest';
import scoring from '../utils/scoring.js';

const {
  SCALE_DESCRIPTIONS,
  calculateIndicatorScore,
  calculateOverallEvaluation,
  calculateEvaluateeProgress,
  sortRecords,
  validateEmail,
  validatePasswordStrength,
  validateScoreRange,
  validateUrl,
} = scoring;

describe('Scoring & Validation Unit Tests (7.4, 7.5)', () => {
  it('provides 4 official Thai scale descriptions', () => {
    expect(SCALE_DESCRIPTIONS).toHaveLength(4);
    expect(SCALE_DESCRIPTIONS[0].description).toContain('ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก');
    expect(SCALE_DESCRIPTIONS[3].description).toContain('สูงกว่าระดับการปฏิบัติที่คาดหวัง');
  });

  it('calculates score_1_4 and yes_no indicator scores accurately', () => {
    const s14 = calculateIndicatorScore({ type: 'score_1_4', weight: 2, max_score: 4 }, { score: 3 });
    expect(s14.scored).toBe(true);
    expect(s14.percent).toBe(75);
    expect(s14.weightedScore).toBe(1.5);

    const yn = calculateIndicatorScore({ type: 'yes_no', weight: 1 }, { value_yes_no: 1 });
    expect(yn.scored).toBe(true);
    expect(yn.percent).toBe(100);
    expect(yn.weightedScore).toBe(1);

    const ynNo = calculateIndicatorScore({ type: 'yes_no', weight: 1 }, { value_yes_no: 0 });
    expect(ynNo.scored).toBe(true);
    expect(ynNo.percent).toBe(0);
  });

  it('calculates weighted overall evaluation summary across topics', () => {
    const topics = [
      { id: 1, code: 'T1', title_th: 'Topic 1', weight: 0.6, active: 1 },
      { id: 2, code: 'T2', title_th: 'Topic 2', weight: 0.4, active: 1 },
    ];
    const indicators = [
      { id: 10, topic_id: 1, code: 'I1', name_th: 'Ind 1', type: 'score_1_4', weight: 1, max_score: 4, active: 1 },
      { id: 20, topic_id: 2, code: 'I2', name_th: 'Ind 2', type: 'yes_no', weight: 1, active: 1 },
    ];
    const results = [
      { indicator_id: 10, score: 4 },
      { indicator_id: 20, value_yes_no: 0 },
    ];

    const summary = calculateOverallEvaluation(topics, indicators, results, 100);
    expect(summary.percent).toBe(60);
    expect(summary.totalScore).toBe(60);
    expect(summary.gradeLabel).toBe('พอใช้');
    expect(summary.scoredIndicators).toBe(2);
  });

  it('computes evaluatee completion progress across indicators', () => {
    const indicators = [
      { id: 1, code: 'A1', name_th: 'One', active: 1 },
      { id: 2, code: 'A2', name_th: 'Two', active: 1 },
    ];
    const selfEvals = [{ indicator_id: 1, score: 4 }];
    const details = [{ indicator_id: 1, title: 'Detail 1' }];
    const attachments = [];

    const prog = calculateEvaluateeProgress(indicators, selfEvals, details, attachments);
    expect(prog.totalIndicators).toBe(2);
    expect(prog.completedIndicators).toBe(1);
    expect(prog.percent).toBe(50);
  });

  it('sorts records ascending and descending', () => {
    const items = [
      { name: 'B', score: 70 },
      { name: 'A', score: 95 },
      { name: 'C', score: 80 },
    ];
    const desc = sortRecords(items, 'score', true);
    expect(desc.map((x) => x.name)).toEqual(['A', 'C', 'B']);
    const asc = sortRecords(items, 'score', false);
    expect(asc.map((x) => x.name)).toEqual(['B', 'C', 'A']);
  });

  it('validates email, password strength, score range, and URLs', () => {
    expect(validateEmail('teacher@ccollege.ac.th')).toBe(true);
    expect(validateEmail('invalid-email')).toBe(false);

    expect(validatePasswordStrength('123456')).toBe(true);
    expect(validatePasswordStrength('123')).toBe(false);

    expect(validateScoreRange(3, 1, 4)).toBe(true);
    expect(validateScoreRange(5, 1, 4)).toBe(false);

    expect(validateUrl('https://drive.google.com/file/1')).toBe(true);
    expect(validateUrl('ftp://bad.local')).toBe(false);
  });
});
