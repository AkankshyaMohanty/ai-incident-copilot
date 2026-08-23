# SignalPilot — AI Incident Copilot

An AI-assisted production incident investigation tool that correlates metrics,
logs, traces, database signals, queue behavior, and infrastructure telemetry
before generating evidence-backed root-cause hypotheses.

## Version 0.2.0

v0.2 expands SignalPilot from an incident analyzer into a small incident-response
workspace.

### New in v0.2

- healthy-vs-incident baseline comparison
- metric regression deltas
- trace latency regression deltas
- evidence-grounded incident chat
- suggested incident questions
- AI postmortem generator
- Markdown postmortem export
- explicit unknowns / missing-evidence section
- role-based postmortem action items
- single server-side gateway supporting:
  - incident analysis
  - incident chat
  - postmortem generation

## Core architecture

```text
Current incident telemetry
        |
        +-------- Healthy baseline
        |              |
        v              v
     Normalization + regression analysis
                    |
                    v
            Local correlation engine
                    |
        +-----------+-----------+
        |           |           |
        v           v           v
  Hypotheses     Evidence     Counter-signals
        |           |           |
        +-----------+-----------+
                    |
                    v
          Evidence-constrained context
                    |
        +-----------+------------+
        |           |            |
        v           v            v
    AI RCA      Incident chat  Postmortem
```

The local correlation and baseline comparison work without an AI provider.

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Vercel serverless function
- OpenAI JavaScript SDK
- Browser localStorage

## Features

### Deterministic incident investigation

- metrics anomaly detection
- log error/warning extraction
- distributed trace latency analysis
- slow-span detection
- database/queue/infrastructure signal classification
- ranked root-cause hypotheses
- evidence references
- counter-signals
- causal failure chains
- investigation steps

### Healthy-vs-incident comparison

Incident JSON may include:

```json
{
  "baseline": {
    "label": "Healthy workload",
    "metrics": [],
    "spans": []
  }
}
```

SignalPilot then displays:

```text
Healthy                    Incident
API p95    850 ms          14,200 ms
DB conns    52%               92%
Queue       24                780

PostgreSQL span
95 ms  →  11,340 ms
```

### Evidence-grounded incident chat

Chat prompts include only:

- sanitized incident metadata
- normalized evidence
- local hypotheses
- counter-signals
- baseline regressions
- timeline
- slowest span
- recent chat turns

The model is instructed to say when the available evidence cannot answer a
question.

### AI postmortem

The generated draft separates:

- executive summary
- supported impact statements
- timeline
- root cause + confidence
- contributing factors
- detection observations
- resolution observations
- action items
- unknowns / follow-up questions

It can be exported as Markdown.

## Run locally

```bash
npm install
npm run dev
```

The local deterministic UI works without an OpenAI key. For local testing of the
Vercel function, use the Vercel development runtime or deploy the project.

## Production build

```bash
npm run build
```

## Vercel + OpenAI setup

The repository contains:

```text
api/analyze-incident.mjs
```

Configure these server-side environment variables in Vercel:

```text
OPENAI_API_KEY=...
OPENAI_MODEL=gpt-5.6
```

The browser calls:

```text
/api/analyze-incident
```

The provider secret never needs to be sent to browser JavaScript.

Do not use:

```text
VITE_OPENAI_API_KEY
```

for an OpenAI secret.

## Gateway tasks

The endpoint supports:

```text
incident-analysis
incident-chat
postmortem
```

All use the OpenAI Responses API through the official JavaScript SDK.

The API call uses:

```js
client.responses.create({
  model: process.env.OPENAI_MODEL || "gpt-5.6",
  store: false,
  input: [...]
})
```

## Security and grounding

SignalPilot deliberately separates:

```text
Observed evidence
Local deterministic hypotheses
AI-generated conclusions
Unknown / missing evidence
```

This prevents the UI from presenting model inference as observed telemetry.

Provider API keys remain on the server.

## Included scenarios

- PostgreSQL connection saturation
- downstream dependency outage
- worker CPU/event-loop saturation

Each built-in scenario includes a sanitized healthy baseline.

## Suggested v0.3

- OpenTelemetry OTLP JSON import
- service dependency graph
- multi-trace correlation
- runbook retrieval / RAG
- remediation command suggestions with approval gates
- incident state/history
- Slack/Jira-style incident artifact export
- automated tests for correlation rules and gateway contracts
