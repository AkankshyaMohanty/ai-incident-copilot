import type { IncidentInput } from "../types";

export interface IncidentExample {
  id: string;
  name: string;
  description: string;
  incident: IncidentInput;
}

export const examples: IncidentExample[] = [
  {
    id: "db-pool",
    name: "DB connection saturation",
    description:
      "API latency, queue backlog, slow DB span, and connection acquisition errors correlate around PostgreSQL saturation.",
    incident: {
      incidentId: "INC-2401",
      title: "Backup API latency and queue backlog",
      startedAt: "2026-08-23T05:02:00Z",
      summary:
        "Backup start requests exceed latency SLO while asynchronous job backlog grows.",
      metrics: [
        {
          name: "api_latency_p95",
          value: 14200,
          unit: "ms",
          baseline: 850,
          threshold: 2000,
          service: "backup-api"
        },
        {
          name: "postgres_connections_used",
          value: 92,
          unit: "%",
          baseline: 52,
          threshold: 80,
          service: "postgresql"
        },
        {
          name: "ecs_cpu",
          value: 37,
          unit: "%",
          baseline: 35,
          threshold: 80,
          service: "job-worker"
        },
        {
          name: "ecs_memory",
          value: 61,
          unit: "%",
          baseline: 58,
          threshold: 85,
          service: "job-worker"
        },
        {
          name: "queue_depth",
          value: 780,
          unit: "messages",
          baseline: 24,
          threshold: 200,
          service: "backup-queue"
        }
      ],
      logs: [
        {
          timestamp: "2026-08-23T05:02:04.122Z",
          service: "backup-api",
          level: "INFO",
          message: "POST /backup/start request received",
          traceId: "trace-db-001"
        },
        {
          timestamp: "2026-08-23T05:02:04.663Z",
          service: "job-worker",
          level: "INFO",
          message: "Processing backup job JOB-8871",
          traceId: "trace-db-001"
        },
        {
          timestamp: "2026-08-23T05:02:12.882Z",
          service: "job-worker",
          level: "ERROR",
          message: "PostgreSQL connection acquisition timeout after 8000ms",
          traceId: "trace-db-001"
        },
        {
          timestamp: "2026-08-23T05:02:16.910Z",
          service: "job-worker",
          level: "WARN",
          message: "Job processing exceeded expected duration",
          traceId: "trace-db-001"
        }
      ],
      spans: [
        {
          traceId: "trace-db-001",
          spanId: "span-api",
          service: "backup-api",
          operation: "POST /backup/start",
          durationMs: 14280,
          status: "ERROR"
        },
        {
          traceId: "trace-db-001",
          spanId: "span-worker",
          parentSpanId: "span-api",
          service: "job-worker",
          operation: "process BackupUser",
          durationMs: 13820,
          status: "ERROR"
        },
        {
          traceId: "trace-db-001",
          spanId: "span-db",
          parentSpanId: "span-worker",
          service: "postgresql",
          operation: "acquire connection + SELECT",
          durationMs: 11340,
          status: "ERROR",
          attributes: {
            "db.system": "postgresql",
            "db.operation": "SELECT"
          }
        },
        {
          traceId: "trace-db-001",
          spanId: "span-s3",
          parentSpanId: "span-worker",
          service: "s3",
          operation: "PutObject",
          durationMs: 910,
          status: "OK"
        }
      ],
      baseline: {
        label: "Healthy workload · prior 7-day median",
        metrics: [
          {
            name: "api_latency_p95",
            value: 850,
            unit: "ms",
            service: "backup-api"
          },
          {
            name: "postgres_connections_used",
            value: 52,
            unit: "%",
            service: "postgresql"
          },
          {
            name: "ecs_cpu",
            value: 35,
            unit: "%",
            service: "job-worker"
          },
          {
            name: "ecs_memory",
            value: 58,
            unit: "%",
            service: "job-worker"
          },
          {
            name: "queue_depth",
            value: 24,
            unit: "messages",
            service: "backup-queue"
          }
        ],
        spans: [
          {
            service: "backup-api",
            operation: "POST /backup/start",
            durationMs: 920,
            status: "OK"
          },
          {
            service: "job-worker",
            operation: "process BackupUser",
            durationMs: 610,
            status: "OK"
          },
          {
            service: "postgresql",
            operation: "acquire connection + SELECT",
            durationMs: 95,
            status: "OK"
          },
          {
            service: "s3",
            operation: "PutObject",
            durationMs: 720,
            status: "OK"
          }
        ],
        notes: ["Baseline values are sanitized demo data."]
      },
      notes: [
        "No deployment occurred in the previous hour.",
        "Customer traffic increased approximately 18%."
      ]
    }
  },
  {
    id: "downstream",
    name: "Downstream dependency outage",
    description:
      "Normal compute and database signals, but repeated HTTP 503s from an external dependency dominate the failing trace.",
    incident: {
      incidentId: "INC-2402",
      title: "User sync failures after dependency degradation",
      startedAt: "2026-08-23T06:21:00Z",
      summary:
        "User synchronization error rate increased sharply while internal resource usage remains normal.",
      metrics: [
        {
          name: "sync_error_rate",
          value: 38,
          unit: "%",
          baseline: 0.8,
          threshold: 5,
          service: "sync-service"
        },
        {
          name: "ecs_cpu",
          value: 31,
          unit: "%",
          baseline: 33,
          threshold: 80,
          service: "sync-service"
        },
        {
          name: "postgres_connections_used",
          value: 47,
          unit: "%",
          baseline: 50,
          threshold: 80,
          service: "postgresql"
        }
      ],
      logs: [
        {
          timestamp: "2026-08-23T06:21:03.000Z",
          service: "sync-service",
          level: "ERROR",
          message: "Directory provider returned HTTP 503 Service Unavailable",
          traceId: "trace-http-009"
        },
        {
          timestamp: "2026-08-23T06:21:05.300Z",
          service: "sync-service",
          level: "WARN",
          message: "Retry attempt 3 scheduled after provider failure",
          traceId: "trace-http-009"
        }
      ],
      spans: [
        {
          traceId: "trace-http-009",
          spanId: "root",
          service: "sync-service",
          operation: "sync domain",
          durationMs: 9820,
          status: "ERROR"
        },
        {
          traceId: "trace-http-009",
          spanId: "provider",
          parentSpanId: "root",
          service: "directory-provider",
          operation: "GET /users",
          durationMs: 8900,
          status: "ERROR",
          attributes: {
            "http.response.status_code": 503
          }
        },
        {
          traceId: "trace-http-009",
          spanId: "db",
          parentSpanId: "root",
          service: "postgresql",
          operation: "SELECT domain settings",
          durationMs: 42,
          status: "OK"
        }
      ],
      baseline: {
        label: "Healthy sync window",
        metrics: [
          {
            name: "sync_error_rate",
            value: 0.8,
            unit: "%",
            service: "sync-service"
          },
          {
            name: "ecs_cpu",
            value: 33,
            unit: "%",
            service: "sync-service"
          },
          {
            name: "postgres_connections_used",
            value: 50,
            unit: "%",
            service: "postgresql"
          }
        ],
        spans: [
          {
            service: "sync-service",
            operation: "sync domain",
            durationMs: 1100,
            status: "OK"
          },
          {
            service: "directory-provider",
            operation: "GET /users",
            durationMs: 760,
            status: "OK"
          },
          {
            service: "postgresql",
            operation: "SELECT domain settings",
            durationMs: 39,
            status: "OK"
          }
        ]
      },
      notes: ["No unusual PostgreSQL latency observed."]
    }
  },
  {
    id: "cpu",
    name: "Worker CPU saturation",
    description:
      "High CPU and slow worker spans correlate with queue growth while database signals remain healthy.",
    incident: {
      incidentId: "INC-2403",
      title: "Processing slowdown on archive workers",
      startedAt: "2026-08-23T07:40:00Z",
      summary:
        "Archive processing throughput dropped and queue depth increased.",
      metrics: [
        {
          name: "ecs_cpu",
          value: 96,
          unit: "%",
          baseline: 44,
          threshold: 80,
          service: "archive-worker"
        },
        {
          name: "queue_depth",
          value: 460,
          unit: "messages",
          baseline: 32,
          threshold: 150,
          service: "archive-queue"
        },
        {
          name: "postgres_connections_used",
          value: 45,
          unit: "%",
          baseline: 48,
          threshold: 80,
          service: "postgresql"
        }
      ],
      logs: [
        {
          timestamp: "2026-08-23T07:40:03.110Z",
          service: "archive-worker",
          level: "WARN",
          message: "Event loop delay exceeded 2200ms",
          traceId: "trace-cpu-004"
        },
        {
          timestamp: "2026-08-23T07:40:09.000Z",
          service: "archive-worker",
          level: "ERROR",
          message: "Job exceeded processing deadline",
          traceId: "trace-cpu-004"
        }
      ],
      spans: [
        {
          traceId: "trace-cpu-004",
          spanId: "worker",
          service: "archive-worker",
          operation: "compress archive batch",
          durationMs: 16100,
          status: "ERROR"
        },
        {
          traceId: "trace-cpu-004",
          spanId: "db",
          parentSpanId: "worker",
          service: "postgresql",
          operation: "UPDATE archive state",
          durationMs: 68,
          status: "OK"
        }
      ],
      baseline: {
        label: "Healthy archive processing",
        metrics: [
          {
            name: "ecs_cpu",
            value: 44,
            unit: "%",
            service: "archive-worker"
          },
          {
            name: "queue_depth",
            value: 32,
            unit: "messages",
            service: "archive-queue"
          },
          {
            name: "postgres_connections_used",
            value: 48,
            unit: "%",
            service: "postgresql"
          }
        ],
        spans: [
          {
            service: "archive-worker",
            operation: "compress archive batch",
            durationMs: 2900,
            status: "OK"
          },
          {
            service: "postgresql",
            operation: "UPDATE archive state",
            durationMs: 61,
            status: "OK"
          }
        ]
      }
    }
  }
];

export const starterIncident = JSON.stringify(examples[0].incident, null, 2);
