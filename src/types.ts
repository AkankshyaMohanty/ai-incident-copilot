export type Severity = "Critical" | "High" | "Medium" | "Low";
export type SignalType = "metric" | "log" | "trace" | "database" | "queue" | "infra";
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

export interface IncidentInput {
  incidentId: string;
  title: string;
  startedAt: string;
  summary: string;
  metrics: MetricSignal[];
  logs: LogSignal[];
  spans: SpanSignal[];
  notes?: string[];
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

export interface IncidentAnalysis {
  severity: Severity;
  healthScore: number;
  evidence: Evidence[];
  hypotheses: Hypothesis[];
  affectedServices: string[];
  slowestSpan?: SpanSignal;
  errorCount: number;
  warningCount: number;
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
