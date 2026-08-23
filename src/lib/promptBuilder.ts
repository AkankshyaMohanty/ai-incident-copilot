import type { IncidentAnalysis, IncidentInput } from "../types";

export function buildIncidentPrompt(
  incident: IncidentInput,
  analysis: IncidentAnalysis,
) {
  const compactEvidence = analysis.evidence.slice(0, 12).map((item) => ({
    type: item.signalType,
    severity: item.severity,
    service: item.service,
    title: item.title,
    detail: item.detail,
  }));

  const candidateHypotheses = analysis.hypotheses.slice(0, 3).map((item) => ({
    title: item.title,
    score: item.score,
    confidence: item.confidence,
    evidence: item.evidenceIds,
    counterSignals: item.counterSignals,
  }));

  return `You are a senior production incident investigator.

Analyze only the evidence supplied below. Do not invent metrics, logs, deployments,
queries, or infrastructure state. Distinguish observed evidence from hypotheses.
If evidence is insufficient, say so.

Return an executive summary, most likely root cause, confidence, reasoning points,
and prioritized next investigation steps.

INCIDENT
${JSON.stringify(
  {
    incidentId: incident.incidentId,
    title: incident.title,
    startedAt: incident.startedAt,
    summary: incident.summary,
    notes: incident.notes ?? [],
  },
  null,
  2,
)}

NORMALIZED EVIDENCE
${JSON.stringify(compactEvidence, null, 2)}

LOCAL CORRELATION ENGINE CANDIDATES
${JSON.stringify(candidateHypotheses, null, 2)}

SLOWEST SPAN
${JSON.stringify(analysis.slowestSpan ?? null, null, 2)}
`;
}
