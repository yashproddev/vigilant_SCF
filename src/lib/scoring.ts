import {
  Framework,
  Counterparty,
  Rubric,
  Evaluation,
  BucketResult,
  SubBucketResult,
  Driver,
  RatingScale,
} from "./types";

function applyRubric(
  rawValue: number,
  rubric: Rubric,
): { score: number; explanation: string } {
  if (rubric.type === "linear") {
    const { min, max, minScore, maxScore } = rubric;
    // Direction is encoded by min<max or min>max
    const t = (rawValue - min) / (max - min);
    const clamped = Math.max(0, Math.min(1, t));
    const score = minScore + clamped * (maxScore - minScore);
    return {
      score: Math.round(score),
      explanation: `Linear scale ${min}–${max} → score ${Math.round(score)} (raw ${rawValue})`,
    };
  }
  // banded
  for (let i = 0; i < rubric.bands.length; i++) {
    const band = rubric.bands[i];
    if (band.max === null || rawValue <= band.max) {
      const lower = i === 0 ? "≤" : `${rubric.bands[i - 1].max} <`;
      const upper = band.max === null ? "+∞" : `${band.max}`;
      return {
        score: band.score,
        explanation: `Band ${lower} ${upper} → score ${band.score} (raw ${rawValue})`,
      };
    }
  }
  return { score: 0, explanation: `No band matched raw ${rawValue}` };
}

function daysSince(dateISO?: string): number | null {
  if (!dateISO) return null;
  const ms = Date.now() - new Date(dateISO).getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

export function evaluate(
  counterparty: Counterparty,
  framework: Framework,
  ratingScale: RatingScale,
): Evaluation {
  const relAge = daysSince(counterparty.relationshipStartDate);
  const inputSnapshot: Record<string, number | string | null> = {};
  let coldStartAny = false;

  // 1) Sub-bucket scoring
  const bucketResults: BucketResult[] = framework.buckets.map((bucket) => {
    const subs: SubBucketResult[] = bucket.subBuckets.map((sb) => {
      const raw = counterparty.inputs[sb.id];
      inputSnapshot[sb.id] = raw ?? null;
      // Cold start
      if (relAge !== null && sb.requiresHistoryDays > 0 && relAge < sb.requiresHistoryDays) {
        coldStartAny = true;
        return {
          id: sb.id,
          name: sb.name,
          weight: sb.weight,
          unit: sb.unit,
          direction: sb.direction,
          rawValue: raw ?? null,
          subScore: null,
          available: false,
          reason: "cold_start",
          rubricExplanation: `Cold-start: requires ${sb.requiresHistoryDays}d of history; relationship is ${relAge}d old.`,
        };
      }
      if (raw === null || raw === undefined || raw === "") {
        return {
          id: sb.id,
          name: sb.name,
          weight: sb.weight,
          unit: sb.unit,
          direction: sb.direction,
          rawValue: null,
          subScore: null,
          available: false,
          reason: "missing_data",
          rubricExplanation: `Data not provided.`,
        };
      }
      const numeric = typeof raw === "number" ? raw : Number(raw);
      const { score, explanation } = applyRubric(numeric, sb.rubric);
      return {
        id: sb.id,
        name: sb.name,
        weight: sb.weight,
        unit: sb.unit,
        direction: sb.direction,
        rawValue: numeric,
        subScore: score,
        available: true,
        rubricExplanation: explanation,
      };
    });

    // Bucket aggregation: weighted avg over available sub-buckets, weights re-normalized
    const available = subs.filter((s) => s.available && s.subScore !== null);
    const sumWeights = available.reduce((acc, s) => acc + s.weight, 0);
    const score =
      sumWeights > 0
        ? Math.round(
            available.reduce((acc, s) => acc + s.weight * (s.subScore as number), 0) / sumWeights,
          )
        : null;

    return {
      id: bucket.id,
      name: bucket.name,
      weight: bucket.weight,
      effectiveWeight: bucket.weight, // recalculated below
      score,
      subBuckets: subs,
    };
  });

  // 2) Overall aggregation: weighted avg over buckets with score, weights re-normalized
  const availBuckets = bucketResults.filter((b) => b.score !== null);
  const sumBW = availBuckets.reduce((acc, b) => acc + b.weight, 0);
  for (const b of bucketResults) {
    b.effectiveWeight = sumBW > 0 && b.score !== null ? b.weight / sumBW : 0;
  }
  const overallScore =
    sumBW > 0
      ? Math.round(
          availBuckets.reduce((acc, b) => acc + b.weight * (b.score as number), 0) / sumBW,
        )
      : 0;

  // 3) Coverage = sum weights of available sub-buckets / total
  const allSubs = framework.buckets.flatMap((b) => b.subBuckets);
  const totalWeight = allSubs.reduce((a, s) => a + s.weight, 0);
  const availWeight = bucketResults
    .flatMap((b) => b.subBuckets)
    .filter((s) => s.available)
    .reduce((a, s) => a + s.weight, 0);
  const coveragePct = totalWeight > 0 ? availWeight / totalWeight : 0;

  // 4) Confidence tier
  const confidenceTier =
    coveragePct >= 0.8 ? "high" :
    coveragePct >= 0.6 ? "partial" :
    coveragePct >= 0.4 ? "low" : "insufficient";

  // 5) Rating notch
  const notch =
    ratingScale.notches.find((n) => overallScore >= n.min && overallScore <= n.max) ??
    ratingScale.notches[ratingScale.notches.length - 1];
  const action = ratingScale.actionTiers[notch.tier];

  // 6) Drivers — top contributors above/below 50
  const driverList: Driver[] = bucketResults.flatMap((b) =>
    b.subBuckets
      .filter((s) => s.available && s.subScore !== null)
      .map((s) => ({
        subBucketId: s.id,
        subBucketName: s.name,
        bucketName: b.name,
        weight: s.weight,
        subScore: s.subScore as number,
        contribution: s.weight * ((s.subScore as number) - 50),
      })),
  );
  const positive = [...driverList]
    .filter((d) => d.contribution > 0)
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3);
  const negative = [...driverList]
    .filter((d) => d.contribution < 0)
    .sort((a, b) => a.contribution - b.contribution)
    .slice(0, 3);

  return {
    id: `ev_${Date.now()}`,
    counterpartyId: counterparty.id,
    framework: framework.id,
    evaluatedAt: new Date().toISOString(),
    overallScore,
    rating: notch.rating,
    ratingColor: notch.color,
    actionTier: notch.tier,
    actionTierLabel: action.label,
    coveragePct,
    confidenceTier,
    coldStart: coldStartAny,
    buckets: bucketResults,
    drivers: { positive, negative },
    recommendations: action.recommendations,
    inputSnapshot,
  };
}
