import type {
  AiGatewayResponse,
  IncidentAnalysis,
  IncidentInput,
} from "../types";
import { buildIncidentPrompt } from "./promptBuilder";

export async function requestAiAnalysis(
  gatewayUrl: string,
  incident: IncidentInput,
  analysis: IncidentAnalysis,
): Promise<AiGatewayResponse> {
  if (!gatewayUrl.trim()) {
    throw new Error(
      "Configure a server-side AI gateway URL before running AI analysis.",
    );
  }

  const response = await fetch(gatewayUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      task: "incident-analysis",
      prompt: buildIncidentPrompt(incident, analysis),
      incidentId: incident.incidentId,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI gateway returned HTTP ${response.status}.`);
  }

  const payload = (await response.json()) as Partial<AiGatewayResponse>;

  if (
    !payload.executiveSummary ||
    !payload.likelyRootCause ||
    !payload.confidence
  ) {
    throw new Error("AI gateway response did not match the expected contract.");
  }

  return {
    executiveSummary: payload.executiveSummary,
    likelyRootCause: payload.likelyRootCause,
    confidence: payload.confidence,
    reasoning: Array.isArray(payload.reasoning) ? payload.reasoning : [],
    nextSteps: Array.isArray(payload.nextSteps) ? payload.nextSteps : [],
  };
}
