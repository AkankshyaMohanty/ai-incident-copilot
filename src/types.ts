export type Severity = "Critical" | "High" | "Medium" | "Low";
export type SignalType =
  | "metric"
  | "log"
  | "trace"
  | "database"
  | "queue"
  | "infra";
export type Confidence = "High" | "Medium" | "Low";

export interface MetricSignal {
  name: string;
  value: number;
  unit: string;
  baseline?: number;
  threshold?: number;
  service?: string;
}

export interface LogSignal {
  timestamp: string;
  service: string;
  level: "ERROR" | "WARN" | "INFO";
  message: string;
  traceId?: string;
}

export interface SpanSignal {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  service: string;
  operation: string;
  durationMs: number;
  status: "OK" | "ERROR";
  attributes?: Record<string, string | number | boolean>;
}

export interface BaselineSnapshot {
  label: string;
  metrics: Array<{
    name: string;
    value: number;
    unit: string;
    service?: string;
  }>;
  spans: Array<{
    service: string;
    operation: string;
    durationMs: number;
    status: "OK" | "ERROR";
  }>;
  notes?: string[];
}

export interface IncidentInput {
  incidentId: string;
  title: string;
  startedAt: string;
  summary: string;
  metrics: MetricSignal[];
  logs: LogSignal[];
  spans: SpanSignal[];
  notes?: string[];
  baseline?: BaselineSnapshot;
}

export interface Evidence {
  id: string;
  signalType: SignalType;
  severity: Severity;
  title: string;
  detail: string;
  service?: string;
  value?: string;
}

export interface Hypothesis {
  id: string;
  rank: number;
  title: string;
  confidence: Confidence;
  score: number;
  summary: string;
  evidenceIds: string[];
  causalChain: string[];
  investigationSteps: string[];
  counterSignals: string[];
}

export interface BaselineMetricDelta {
  name: string;
  service?: string;
  unit: string;
  baselineValue: number;
  incidentValue: number;
  delta: number;
  deltaPercent?: number;
  direction: "up" | "down" | "same";
  severity: Severity;
}

export interface BaselineSpanDelta {
  service: string;
  operation: string;
  baselineDurationMs: number;
  incidentDurationMs: number;
  deltaMs: number;
  deltaPercent?: number;
  statusChanged: boolean;
}

export interface BaselineComparison {
  metricDeltas: BaselineMetricDelta[];
  spanDeltas: BaselineSpanDelta[];
  largestMetricRegression?: BaselineMetricDelta;
  largestSpanRegression?: BaselineSpanDelta;
}

export interface IncidentAnalysis {
  severity: Severity;
  healthScore: number;
  evidence: Evidence[];
  hypotheses: Hypothesis[];
  affectedServices: string[];
  slowestSpan?: SpanSignal;
  errorCount: number;
  warningCount: number;
  baselineComparison?: BaselineComparison;
  timeline: Array<{
    timestamp: string;
    title: string;
    detail: string;
    tone: "danger" | "warning" | "info" | "success";
  }>;
}

export interface AiGatewayResponse {
  executiveSummary: string;
  likelyRootCause: string;
  confidence: Confidence;
  reasoning: string[];
  nextSteps: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface AiChatResponse {
  answer: string;
  evidenceUsed: string[];
  confidence: Confidence;
  followUps: string[];
}

export interface PostmortemResponse {
  title: string;
  executiveSummary: string;
  impact: string[];
  timeline: Array<{
    time: string;
    event: string;
  }>;
  rootCause: string;
  rootCauseConfidence: Confidence;
  contributingFactors: string[];
  detection: string[];
  resolution: string[];
  actionItems: Array<{
    priority: "P0" | "P1" | "P2";
    action: string;
    ownerRole: string;
    rationale: string;
  }>;
  unknowns: string[];
}
