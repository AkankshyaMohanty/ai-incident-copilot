import type {
  BaselineComparison,
  BaselineMetricDelta,
  BaselineSpanDelta,
  Evidence,
  Hypothesis,
  IncidentAnalysis,
  IncidentInput,
  Severity,
} from "../types";

function severityRank(severity: Severity) {
  return { Critical: 4, High: 3, Medium: 2, Low: 1 }[severity];
}

function metricEvidence(incident: IncidentInput): Evidence[] {
  const evidence: Evidence[] = [];

  incident.metrics.forEach((metric, index) => {
    const thresholdExceeded =
      metric.threshold !== undefined && metric.value >= metric.threshold;
    const baselineRatio =
      metric.baseline && metric.baseline > 0
        ? metric.value / metric.baseline
        : undefined;

    if (!thresholdExceeded && (!baselineRatio || baselineRatio < 1.8)) return;

    const severe =
      (metric.threshold !== undefined &&
        metric.value >= metric.threshold * 1.25) ||
      (baselineRatio !== undefined && baselineRatio >= 4);

    evidence.push({
      id: `metric-${index}`,
      signalType:
        metric.name.includes("queue")
          ? "queue"
          : metric.name.includes("postgres")
            ? "database"
            : metric.name.includes("cpu") || metric.name.includes("memory")
              ? "infra"
              : "metric",
      severity: severe ? "High" : "Medium",
      title: `${metric.name} is abnormal`,
      detail:
        metric.baseline !== undefined
          ? `${metric.value}${metric.unit} vs baseline ${metric.baseline}${metric.unit}`
          : `${metric.value}${metric.unit}`,
      service: metric.service,
      value: `${metric.value}${metric.unit}`,
    });
  });

  return evidence;
}

function logEvidence(incident: IncidentInput): Evidence[] {
  return incident.logs
    .filter((log) => log.level !== "INFO")
    .map((log, index) => ({
      id: `log-${index}`,
      signalType: "log" as const,
      severity: log.level === "ERROR" ? ("High" as const) : ("Medium" as const),
      title: `${log.level} in ${log.service}`,
      detail: log.message,
      service: log.service,
    }));
}

function traceEvidence(incident: IncidentInput): Evidence[] {
  if (!incident.spans.length) return [];

  const rootDuration = Math.max(...incident.spans.map((span) => span.durationMs));
  return incident.spans
    .filter(
      (span) =>
        span.status === "ERROR" ||
        span.durationMs >= Math.max(rootDuration * 0.5, 1000),
    )
    .map((span, index) => ({
      id: `trace-${index}`,
      signalType: "trace" as const,
      severity:
        span.status === "ERROR" && span.durationMs >= 5000
          ? ("High" as const)
          : ("Medium" as const),
      title: `${span.service}: ${span.operation}`,
      detail: `${span.durationMs.toFixed(0)}ms · ${span.status}`,
      service: span.service,
      value: `${span.durationMs.toFixed(0)}ms`,
    }));
}

function includesAny(input: string, terms: string[]) {
  const normalized = input.toLowerCase();
  return terms.some((term) => normalized.includes(term));
}

function buildHypotheses(
  incident: IncidentInput,
  evidence: Evidence[],
): Hypothesis[] {
  const hypotheses: Hypothesis[] = [];
  const allLogs = incident.logs.map((log) => log.message).join(" ");
  const metric = (name: string) =>
    incident.metrics.find((item) => item.name === name);

  const dbConnections = metric("postgres_connections_used");
  const queueDepth = metric("queue_depth");
  const cpu = incident.metrics.find((item) => item.name.includes("cpu"));
  const memory = incident.metrics.find((item) => item.name.includes("memory"));
  const dbSpans = incident.spans.filter(
    (span) =>
      span.service.toLowerCase().includes("postgres") ||
      String(span.attributes?.["db.system"] ?? "").toLowerCase() === "postgresql",
  );
  const slowestDb = [...dbSpans].sort(
    (a, b) => b.durationMs - a.durationMs,
  )[0];

  let dbScore = 0;
  const dbEvidence: string[] = [];
  const dbCounterSignals: string[] = [];

  if (dbConnections && dbConnections.value >= 80) {
    dbScore += 32;
    const match = evidence.find(
      (item) => item.title === "postgres_connections_used is abnormal",
    );
    if (match) dbEvidence.push(match.id);
  }
  if (
    includesAny(allLogs, [
      "connection acquisition timeout",
      "connection timeout",
      "pool exhausted",
      "too many connections",
    ])
  ) {
    dbScore += 32;
    evidence
      .filter(
        (item) =>
          item.signalType === "log" &&
          includesAny(item.detail, [
            "connection acquisition timeout",
            "connection timeout",
            "pool exhausted",
            "too many connections",
          ]),
      )
      .forEach((item) => dbEvidence.push(item.id));
  }
  if (slowestDb && slowestDb.durationMs >= 3000) {
    dbScore += 24;
    evidence
      .filter(
        (item) =>
          item.signalType === "trace" &&
          item.service === slowestDb.service,
      )
      .forEach((item) => dbEvidence.push(item.id));
  }
  if (queueDepth && queueDepth.threshold && queueDepth.value >= queueDepth.threshold) {
    dbScore += 8;
  }
  if (cpu && cpu.threshold && cpu.value < cpu.threshold * 0.7) {
    dbScore += 4;
    dbCounterSignals.push(
      `Compute CPU is only ${cpu.value}${cpu.unit}, reducing the likelihood of CPU saturation.`,
    );
  }

  if (dbScore > 0) {
    hypotheses.push({
      id: "db-saturation",
      rank: 0,
      title: "PostgreSQL connection or query saturation",
      confidence: dbScore >= 70 ? "High" : dbScore >= 45 ? "Medium" : "Low",
      score: Math.min(dbScore, 100),
      summary:
        "Database access is the strongest correlated bottleneck across connection, trace, and application-log signals.",
      evidenceIds: [...new Set(dbEvidence)],
      causalChain: [
        "Database capacity or query latency degrades",
        "Workers wait longer for PostgreSQL access",
        "Job processing duration rises",
        "Queue backlog grows",
        "End-user request latency or timeout rate increases",
      ],
      investigationSteps: [
        "Check active PostgreSQL sessions and connection saturation.",
        "Identify long-running queries and transactions.",
        "Compare aggregate application pool capacity with database max_connections.",
        "Inspect the slowest database span or SQL query.",
        "Check whether worker/task scaling multiplied connection demand.",
      ],
      counterSignals: dbCounterSignals,
    });
  }

  const downstreamSpans = incident.spans.filter((span) => {
    const statusCode = String(span.attributes?.["http.response.status_code"] ?? "");
    return (
      Number(statusCode) >= 500 ||
      (span.status === "ERROR" &&
        !span.service.toLowerCase().includes("postgres"))
    );
  });
  const has503 = includesAny(allLogs, ["503", "service unavailable"]);
  let dependencyScore = 0;
  const dependencyEvidence: string[] = [];

  if (has503) dependencyScore += 45;
  if (downstreamSpans.some((span) => span.durationMs >= 3000)) {
    dependencyScore += 35;
  }
  if (cpu && cpu.threshold && cpu.value < cpu.threshold) dependencyScore += 8;
  if (
    dbConnections &&
    dbConnections.threshold &&
    dbConnections.value < dbConnections.threshold
  ) {
    dependencyScore += 8;
  }

  if (dependencyScore > 0) {
    evidence
      .filter(
        (item) =>
          includesAny(item.detail, ["503", "service unavailable"]) ||
          downstreamSpans.some((span) => span.service === item.service),
      )
      .forEach((item) => dependencyEvidence.push(item.id));

    hypotheses.push({
      id: "dependency",
      rank: 0,
      title: "Downstream dependency degradation",
      confidence:
        dependencyScore >= 70 ? "High" : dependencyScore >= 45 ? "Medium" : "Low",
      score: Math.min(dependencyScore, 100),
      summary:
        "Errors and latency concentrate around a downstream service while local compute or database pressure is comparatively normal.",
      evidenceIds: [...new Set(dependencyEvidence)],
      causalChain: [
        "Downstream dependency latency/errors increase",
        "Application requests block or retry",
        "Worker/request duration rises",
        "Error rate and backlog increase",
      ],
      investigationSteps: [
        "Inspect downstream HTTP status and latency by endpoint.",
        "Check retry policy, timeout, and circuit-breaker behavior.",
        "Compare provider health with the incident start time.",
        "Review whether retries are amplifying traffic.",
        "Confirm recovery with a synthetic request before draining backlog.",
      ],
      counterSignals: [],
    });
  }

  let cpuScore = 0;
  const cpuEvidence: string[] = [];

  if (cpu && cpu.threshold && cpu.value >= cpu.threshold) {
    cpuScore += 48;
    evidence
      .filter((item) => item.title.includes(cpu.name))
      .forEach((item) => cpuEvidence.push(item.id));
  }
  if (includesAny(allLogs, ["event loop delay", "cpu", "processing deadline"])) {
    cpuScore += 28;
    evidence
      .filter(
        (item) =>
          item.signalType === "log" &&
          includesAny(item.detail, ["event loop delay", "processing deadline"]),
      )
      .forEach((item) => cpuEvidence.push(item.id));
  }
  if (queueDepth && queueDepth.threshold && queueDepth.value >= queueDepth.threshold) {
    cpuScore += 14;
  }
  if (
    dbConnections &&
    dbConnections.threshold &&
    dbConnections.value < dbConnections.threshold
  ) {
    cpuScore += 6;
  }

  if (cpuScore > 0) {
    hypotheses.push({
      id: "cpu-saturation",
      rank: 0,
      title: "Worker CPU or event-loop saturation",
      confidence: cpuScore >= 70 ? "High" : cpuScore >= 45 ? "Medium" : "Low",
      score: Math.min(cpuScore, 100),
      summary:
        "Worker compute pressure correlates with slower processing and backlog growth.",
      evidenceIds: [...new Set(cpuEvidence)],
      causalChain: [
        "CPU-intensive work saturates worker capacity",
        "Per-job processing time increases",
        "Throughput falls",
        "Queue depth grows",
        "Deadlines or request SLAs are exceeded",
      ],
      investigationSteps: [
        "Check CPU by task/container and correlate with request rate.",
        "Profile hot functions or CPU-heavy transformations.",
        "Inspect Node.js event-loop delay if applicable.",
        "Compare worker concurrency with allocated CPU.",
        "Test horizontal scaling versus reducing per-worker concurrency.",
      ],
      counterSignals:
        memory && memory.threshold && memory.value < memory.threshold
          ? [`Memory remains at ${memory.value}${memory.unit}.`]
          : [],
    });
  }

  if (!hypotheses.length) {
    hypotheses.push({
      id: "insufficient",
      rank: 0,
      title: "Insufficient correlated evidence",
      confidence: "Low",
      score: 20,
      summary:
        "The supplied signals do not strongly support a single root-cause hypothesis.",
      evidenceIds: evidence.slice(0, 3).map((item) => item.id),
      causalChain: [
        "Incident detected",
        "Evidence is incomplete or weakly correlated",
      ],
      investigationSteps: [
        "Add logs around the failure window.",
        "Add latency/error metrics by service.",
        "Add distributed trace spans for downstream dependencies.",
        "Compare with a healthy baseline.",
      ],
      counterSignals: [],
    });
  }

  hypotheses.sort((a, b) => b.score - a.score);
  hypotheses.forEach((item, index) => {
    item.rank = index + 1;
  });

  return hypotheses;
}

function buildTimeline(incident: IncidentInput) {
  return incident.logs
    .map((log) => ({
      timestamp: log.timestamp,
      title: `${log.service} · ${log.level}`,
      detail: log.message,
      tone:
        log.level === "ERROR"
          ? ("danger" as const)
          : log.level === "WARN"
            ? ("warning" as const)
            : ("info" as const),
    }))
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    );
}

function deltaSeverity(percent: number | undefined, absolute: number) {
  if (percent !== undefined && percent >= 400) return "Critical" as const;
  if (percent !== undefined && percent >= 150) return "High" as const;
  if (percent !== undefined && percent >= 50) return "Medium" as const;
  if (absolute > 0) return "Low" as const;
  return "Low" as const;
}

function compareBaseline(incident: IncidentInput): BaselineComparison | undefined {
  const baseline = incident.baseline;
  if (!baseline) return undefined;

  const metricDeltas: BaselineMetricDelta[] = baseline.metrics
    .map((healthy) => {
      const current = incident.metrics.find(
        (metric) =>
          metric.name === healthy.name &&
          (metric.service ?? "") === (healthy.service ?? ""),
      );
      if (!current) return undefined;
      const delta = current.value - healthy.value;
      const deltaPercent =
        healthy.value !== 0 ? (delta / Math.abs(healthy.value)) * 100 : undefined;
      return {
        name: current.name,
        service: current.service,
        unit: current.unit,
        baselineValue: healthy.value,
        incidentValue: current.value,
        delta,
        deltaPercent,
        direction: delta > 0 ? "up" : delta < 0 ? "down" : "same",
        severity: deltaSeverity(
          deltaPercent !== undefined ? Math.abs(deltaPercent) : undefined,
          Math.abs(delta),
        ),
      } satisfies BaselineMetricDelta;
    })
    .filter((item): item is BaselineMetricDelta => Boolean(item));

  const spanDeltas: BaselineSpanDelta[] = baseline.spans
    .map((healthy) => {
      const current = incident.spans.find(
        (span) =>
          span.service === healthy.service &&
          span.operation === healthy.operation,
      );
      if (!current) return undefined;
      const deltaMs = current.durationMs - healthy.durationMs;
      const deltaPercent =
        healthy.durationMs !== 0
          ? (deltaMs / healthy.durationMs) * 100
          : undefined;
      return {
        service: current.service,
        operation: current.operation,
        baselineDurationMs: healthy.durationMs,
        incidentDurationMs: current.durationMs,
        deltaMs,
        deltaPercent,
        statusChanged: current.status !== healthy.status,
      } satisfies BaselineSpanDelta;
    })
    .filter((item): item is BaselineSpanDelta => Boolean(item));

  const largestMetricRegression = [...metricDeltas]
    .filter((item) => item.delta > 0)
    .sort(
      (a, b) =>
        Math.abs(b.deltaPercent ?? b.delta) -
        Math.abs(a.deltaPercent ?? a.delta),
    )[0];

  const largestSpanRegression = [...spanDeltas]
    .filter((item) => item.deltaMs > 0)
    .sort((a, b) => b.deltaMs - a.deltaMs)[0];

  return {
    metricDeltas,
    spanDeltas,
    largestMetricRegression,
    largestSpanRegression,
  };
}

export function analyzeIncident(incident: IncidentInput): IncidentAnalysis {
  const evidence = [
    ...metricEvidence(incident),
    ...logEvidence(incident),
    ...traceEvidence(incident),
  ].sort((a, b) => severityRank(b.severity) - severityRank(a.severity));

  const hypotheses = buildHypotheses(incident, evidence);
  const services = new Set<string>();

  incident.metrics.forEach(
    (metric) => metric.service && services.add(metric.service),
  );
  incident.logs.forEach((log) => services.add(log.service));
  incident.spans.forEach((span) => services.add(span.service));

  const slowestSpan = [...incident.spans].sort(
    (a, b) => b.durationMs - a.durationMs,
  )[0];

  const risk = Math.min(
    100,
    evidence.reduce(
      (sum, item) =>
        sum +
        ({ Critical: 25, High: 14, Medium: 7, Low: 2 }[item.severity] ?? 0),
      0,
    ),
  );

  const severity: Severity =
    risk >= 75
      ? "Critical"
      : risk >= 50
        ? "High"
        : risk >= 25
          ? "Medium"
          : "Low";

  return {
    severity,
    healthScore: Math.max(0, 100 - risk),
    evidence,
    hypotheses,
    affectedServices: [...services],
    slowestSpan,
    errorCount: incident.logs.filter((log) => log.level === "ERROR").length,
    warningCount: incident.logs.filter((log) => log.level === "WARN").length,
    baselineComparison: compareBaseline(incident),
    timeline: buildTimeline(incident),
  };
}

export function parseIncident(raw: string): IncidentInput {
  const parsed = JSON.parse(raw) as Partial<IncidentInput>;

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Incident input must be a JSON object.");
  }

  if (!parsed.incidentId || !parsed.title) {
    throw new Error("Incident input must include incidentId and title.");
  }

  return {
    incidentId: parsed.incidentId,
    title: parsed.title,
    startedAt: parsed.startedAt ?? new Date().toISOString(),
    summary: parsed.summary ?? "",
    metrics: Array.isArray(parsed.metrics) ? parsed.metrics : [],
    logs: Array.isArray(parsed.logs) ? parsed.logs : [],
    spans: Array.isArray(parsed.spans) ? parsed.spans : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    baseline:
      parsed.baseline && typeof parsed.baseline === "object"
        ? parsed.baseline
        : undefined,
  };
}
