import type {
  AiChatResponse,
  AiGatewayResponse,
  ChatMessage,
  IncidentAnalysis,
  IncidentInput,
  PostmortemResponse,
} from "../types";
import {
  buildChatPrompt,
  buildIncidentPrompt,
  buildPostmortemPrompt,
} from "./promptBuilder";

async function post<T>(
  gatewayUrl: string,
  payload: Record<string, unknown>,
): Promise<T> {
  if (!gatewayUrl.trim()) {
    throw new Error(
      "Configure a server-side AI gateway URL before running AI features.",
    );
  }

  const response = await fetch(gatewayUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(
      body.error || `AI gateway returned HTTP ${response.status}.`,
    );
  }

  return body as T;
}

export function requestAiAnalysis(
  gatewayUrl: string,
  incident: IncidentInput,
  analysis: IncidentAnalysis,
) {
  return post<AiGatewayResponse>(gatewayUrl, {
    task: "incident-analysis",
    prompt: buildIncidentPrompt(incident, analysis),
    incidentId: incident.incidentId,
  });
}

export function requestAiChat(
  gatewayUrl: string,
  incident: IncidentInput,
  analysis: IncidentAnalysis,
  history: ChatMessage[],
  question: string,
) {
  return post<AiChatResponse>(gatewayUrl, {
    task: "incident-chat",
    prompt: buildChatPrompt(incident, analysis, history, question),
    incidentId: incident.incidentId,
  });
}

export function requestPostmortem(
  gatewayUrl: string,
  incident: IncidentInput,
  analysis: IncidentAnalysis,
) {
  return post<PostmortemResponse>(gatewayUrl, {
    task: "postmortem",
    prompt: buildPostmortemPrompt(incident, analysis),
    incidentId: incident.incidentId,
  });
}
