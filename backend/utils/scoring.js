// backend/utils/scoring.js
// Pure scoring, progress calculation, sorting, and validation helpers (testable without DB).

const SCALE_DESCRIPTIONS = [
  {
    level: 1,
    label: 'ระดับ 1',
    description: 'ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก',
  },
  {
    level: 2,
    label: 'ระดับ 2',
    description: 'ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวัง',
  },
  {
    level: 3,
    label: 'ระดับ 3',
    description: 'ปฏิบัติได้ตามระดับการปฏิบัติที่คาดหวัง',
  },
  {
    level: 4,
    label: 'ระดับ 4',
    description: 'ปฏิบัติได้สูงกว่าระดับการปฏิบัติที่คาดหวัง',
  },
];

/**
 * Compute score metrics for a single indicator and its result row.
 */
function calculateIndicatorScore(indicator, result) {
  const indWeight = Number(indicator?.weight ?? 1);
  const type = indicator?.type || 'score_1_4';

  if (!result) {
    return {
      scored: false,
      rawValue: null,
      maxValue: type === 'yes_no' || type === 'file_url' ? 1 : Number(indicator?.max_score ?? 4),
      percent: 0,
      weightedScore: 0,
      maxWeightedScore: indWeight,
    };
  }

  if (type === 'yes_no' || type === 'file_url') {
    const hasVal = result.value_yes_no !== null && result.value_yes_no !== undefined;
    const yn = hasVal ? Number(result.value_yes_no) : (Number(result.score) > 0 ? 1 : 0);
    const isScored = hasVal || (result.score !== null && result.score !== undefined);
    const pct = isScored ? (yn === 1 ? 100 : 0) : 0;
    return {
      scored: isScored,
      rawValue: isScored ? yn : null,
      maxValue: 1,
      percent: pct,
      weightedScore: isScored ? (yn === 1 ? indWeight : 0) : 0,
      maxWeightedScore: indWeight,
    };
  }

  // score_1_4
  const maxScore = Number(indicator?.max_score ?? 4) || 4;
  const raw = result.score !== null && result.score !== undefined ? Number(result.score) : null;
  if (raw === null || Number.isNaN(raw)) {
    return {
      scored: false,
      rawValue: null,
      maxValue: maxScore,
      percent: 0,
      weightedScore: 0,
      maxWeightedScore: indWeight,
    };
  }
  const clamped = Math.max(0, Math.min(raw, maxScore));
  const pct = (clamped / maxScore) * 100;
  return {
    scored: true,
    rawValue: clamped,
    maxValue: maxScore,
    percent: Number(pct.toFixed(2)),
    weightedScore: Number(((clamped / maxScore) * indWeight).toFixed(4)),
    maxWeightedScore: indWeight,
  };
}

/**
 * Summarize a single topic across its indicators and results.
 */
function calculateTopicSummary(topic, indicators, results) {
  const topicIndicators = (indicators || []).filter(
    (ind) => Number(ind.topic_id) === Number(topic.id) && (ind.active === undefined || Number(ind.active) === 1)
  );
  const resultMap = new Map();
  for (const r of results || []) {
    resultMap.set(Number(r.indicator_id), r);
  }

  let sumWeighted = 0;
  let sumMaxWeighted = 0;
  let scoredCount = 0;

  const indicatorBreakdown = topicIndicators.map((ind) => {
    const res = resultMap.get(Number(ind.id));
    const calc = calculateIndicatorScore(ind, res);
    sumWeighted += calc.weightedScore;
    sumMaxWeighted += calc.maxWeightedScore;
    if (calc.scored) scoredCount += 1;
    return {
      indicator_id: ind.id,
      code: ind.code,
      name_th: ind.name_th,
      type: ind.type,
      weight: Number(ind.weight ?? 1),
      ...calc,
      notes: res?.notes ?? null,
    };
  });

  const topicWeight = Number(topic?.weight ?? 0);
  const percent = sumMaxWeighted > 0 ? Number(((sumWeighted / sumMaxWeighted) * 100).toFixed(2)) : 0;
  const weightedTopicScore = Number(((percent / 100) * topicWeight * 100).toFixed(2));

  return {
    topic_id: topic.id,
    code: topic.code,
    title_th: topic.title_th,
    weight: topicWeight,
    totalIndicators: topicIndicators.length,
    scoredIndicators: scoredCount,
    percent,
    weightedTopicScore,
    maxTopicScore: Number((topicWeight * 100).toFixed(2)),
    indicators: indicatorBreakdown,
  };
}

/**
 * Determine Thai performance grade label from percentage (0-100).
 */
function getPerformanceLabel(percent) {
  if (percent >= 90) return 'ดีเด่น';
  if (percent >= 80) return 'ดีมาก';
  if (percent >= 70) return 'ดี';
  if (percent >= 60) return 'พอใช้';
  return 'ควรพัฒนา';
}

/**
 * Compute overall evaluation summary across all active topics and indicators.
 */
function calculateOverallEvaluation(topics, indicators, results, base = 100) {
  const activeTopics = (topics || []).filter((t) => t.active === undefined || Number(t.active) === 1);
  const topicSummaries = activeTopics.map((t) => calculateTopicSummary(t, indicators, results));

  const totalTopicWeight = topicSummaries.reduce((acc, t) => acc + Number(t.weight || 0), 0);
  let overallPercent = 0;

  if (totalTopicWeight > 0) {
    const weightedPctSum = topicSummaries.reduce((acc, t) => acc + (t.percent * Number(t.weight || 0)), 0);
    overallPercent = Number((weightedPctSum / totalTopicWeight).toFixed(2));
  } else if (topicSummaries.length > 0) {
    const totalScored = topicSummaries.reduce((acc, t) => acc + t.percent, 0);
    overallPercent = Number((totalScored / topicSummaries.length).toFixed(2));
  }

  const totalIndicators = topicSummaries.reduce((acc, t) => acc + t.totalIndicators, 0);
  const scoredIndicators = topicSummaries.reduce((acc, t) => acc + t.scoredIndicators, 0);
  const totalScore = Number(((overallPercent / 100) * base).toFixed(2));

  return {
    totalScore,
    maxScore: base,
    percent: overallPercent,
    gradeLabel: getPerformanceLabel(overallPercent),
    totalIndicators,
    scoredIndicators,
    topics: topicSummaries,
  };
}

/**
 * Calculate evaluatee completion progress across indicators based on self-eval, details, or attachments.
 */
function calculateEvaluateeProgress(indicators, selfEvals, details, attachments) {
  const activeIndicators = (indicators || []).filter((i) => i.active === undefined || Number(i.active) === 1);
  const selfMap = new Map();
  for (const s of selfEvals || []) {
    selfMap.set(Number(s.indicator_id), s);
  }

  const detailCountMap = new Map();
  for (const d of details || []) {
    const id = Number(d.indicator_id);
    detailCountMap.set(id, (detailCountMap.get(id) || 0) + 1);
  }

  const attachmentCountMap = new Map();
  for (const a of attachments || []) {
    const id = Number(a.indicator_id);
    attachmentCountMap.set(id, (attachmentCountMap.get(id) || 0) + 1);
  }

  let completedIndicators = 0;
  const byIndicator = activeIndicators.map((ind) => {
    const id = Number(ind.id);
    const selfEval = selfMap.get(id);
    const detailCount = detailCountMap.get(id) || 0;
    const attachmentCount = attachmentCountMap.get(id) || 0;
    const hasSelfScore = Boolean(
      selfEval &&
      ((selfEval.score !== null && selfEval.score !== undefined) ||
        (selfEval.value_yes_no !== null && selfEval.value_yes_no !== undefined))
    );
    const completed = hasSelfScore && (detailCount > 0 || attachmentCount > 0);
    const partial = !completed && (hasSelfScore || detailCount > 0 || attachmentCount > 0);
    if (completed) completedIndicators += 1;
    return {
      indicator_id: ind.id,
      code: ind.code,
      name_th: ind.name_th,
      hasSelfScore,
      detailCount,
      attachmentCount,
      completed,
      partial,
    };
  });

  const totalIndicators = activeIndicators.length;
  const percent = totalIndicators > 0 ? Number(((completedIndicators / totalIndicators) * 100).toFixed(2)) : 0;

  return {
    totalIndicators,
    completedIndicators,
    percent,
    byIndicator,
  };
}

/**
 * Generic immutable record sorter supporting numeric and Thai/string fields.
 */
function sortRecords(items, field, desc = false) {
  const copy = [...(items || [])];
  copy.sort((a, b) => {
    const va = a?.[field];
    const vb = b?.[field];
    if (va === vb) return 0;
    if (va === null || va === undefined) return 1;
    if (vb === null || vb === undefined) return -1;

    let cmp = 0;
    if (typeof va === 'number' && typeof vb === 'number') {
      cmp = va - vb;
    } else {
      cmp = String(va).localeCompare(String(vb), 'th');
    }
    return desc ? -cmp : cmp;
  });
  return copy;
}

function validateEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function validatePasswordStrength(password) {
  if (typeof password !== 'string') return false;
  const trimmed = password.trim();
  return trimmed.length >= 6 && trimmed.length <= 100;
}

function validateScoreRange(score, min = 1, max = 4) {
  const n = Number(score);
  if (Number.isNaN(n)) return false;
  return n >= min && n <= max;
}

function validateUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

module.exports = {
  SCALE_DESCRIPTIONS,
  calculateIndicatorScore,
  calculateTopicSummary,
  calculateOverallEvaluation,
  calculateEvaluateeProgress,
  getPerformanceLabel,
  sortRecords,
  validateEmail,
  validatePasswordStrength,
  validateScoreRange,
  validateUrl,
};
