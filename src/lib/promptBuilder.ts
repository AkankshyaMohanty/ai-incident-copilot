import type {
  ChatMessage,
  IncidentAnalysis,
  IncidentInput,
} from "../types";

function compactIncident(incident: IncidentInput, analysis: IncidentAnalysis) {
  return {
    incident: {
      incidentId: incident.incidentId,
      title: incident.title,
      startedAt: incident.startedAt,
      summary: incident.summary,
      notes: incident.notes ?? [],
    },
    evidence: analysis.evidence.slice(0, 16).map((item) => ({
      id: item.id,
      type: item.signalType,
      severity: item.severity,
      service: item.service,
      title: item.title,
      detail: item.detail,
    })),
    hypotheses: analysis.hypotheses.slice(0, 3).map((item) => ({
      title: item.title,
      score: item.score,
      confidence: item.confidence,
      evidenceIds: item.evidenceIds,
      counterSignals: item.counterSignals,
    })),
    baselineComparison: analysis.baselineComparison,
    slowestSpan: analysis.slowestSpan ?? null,
    timeline: analysis.timeline,
  };
}

export function buildIncidentPrompt(
  incident: IncidentInput,
  analysis: IncidentAnalysis,
) {
  return `You are a senior production incident investigator.

Analyze only the evidence supplied below. Do not invent metrics, logs, deployments,
queries, or infrastructure state. Distinguish observed evidence from hypotheses.
If evidence is insufficient, say so.

Return an executive summary, most likely root cause, confidence, reasoning points,
and prioritized next investigation steps.

INCIDENT PACKAGE
${JSON.stringify(compactIncident(incident, analysis), null, 2)}
`;
}

export function buildChatPrompt(
  incident: IncidentInput,
  analysis: IncidentAnalysis,
  history: ChatMessage[],
  question: string,
) {
  return `You are an evidence-grounded production incident copilot.

Rules:
- Answer only from the supplied incident package.
- Never claim an unobserved deployment, query, configuration change, owner, or infrastructure event.
- Label inference as hypothesis.
- When the data cannot answer the question, explicitly say which evidence is missing.
- Cite relevant evidence IDs in your answer when possible.
- Do not expose secrets or request credentials.

INCIDENT PACKAGE
${JSON.stringify(compactIncident(incident, analysis), null, 2)}

RECENT CHAT
${JSON.stringify(
  history.slice(-6).map((message) => ({
    role: message.role,
    content: message.content,
  })),
  null,
  2,
)}

QUESTION
${question}
`;
}

export function buildPostmortemPrompt(
  incident: IncidentInput,
  analysis: IncidentAnalysis,
) {
  return `You are drafting a blameless engineering incident postmortem.

Use only the evidence below. Separate observed facts from hypotheses. Do not
invent customer counts, financial impact, deployment details, resolution times,
owners, or causal claims that are not supported. Put unresolved items in unknowns.

INCIDENT PACKAGE
${JSON.stringify(compactIncident(incident, analysis), null, 2)}

Create:
- concise title
- executive summary
- supported impact statements
- timeline
- root cause with confidence
- contributing factors
- detection observations
- resolution observations
- prioritized engineering action items with role-based owners
- unknowns requiring follow-up
`;
}
