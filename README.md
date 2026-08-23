# SignalPilot — AI Incident Copilot

An AI-assisted production incident investigation tool that correlates metrics,
logs, distributed traces, database signals, queue behavior, and infrastructure
telemetry before generating evidence-backed root-cause hypotheses.

## Why this project exists

A weak AI incident tool sends a large log dump directly to an LLM.

SignalPilot uses a different architecture:

```text
Raw incident evidence
        |
        v
Normalization
        |
        +---- metrics
        +---- logs
        +---- traces
        +---- database
        +---- queues
        +---- infrastructure
        |
        v
Local correlation engine
        |
        +---- anomalies
        +---- ranked hypotheses
        +---- evidence mapping
        +---- counter-signals
        |
        v
Evidence-constrained prompt
        |
        v
Optional server-side AI gateway
```

The local analysis works without an AI provider.

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Browser localStorage

No backend is required for local/demo analysis.

A Vercel serverless AI gateway is included for real LLM reasoning using the OpenAI Responses API.

## v0.1 features

- Paste incident JSON
- Upload sanitized incident JSON
- Built-in production incident scenarios
- Metrics anomaly detection
- Log error/warning extraction
- Distributed trace latency analysis
- Slow-span detection
- Affected-service discovery
- Incident timeline
- Health/severity score
- Ranked root-cause hypotheses
- Evidence attached to each hypothesis
- Counter-signals
- Causal failure-chain visualization
- Prioritized investigation steps
- Evidence-constrained AI prompt builder
- Optional AI gateway integration
- Prompt preview/copy
- Analysis JSON export
- Browser persistence
- Responsive UI

## Included scenarios

### PostgreSQL connection saturation

Correlates:

- database connection utilization
- connection acquisition timeouts
- slow PostgreSQL trace span
- growing queue depth
- normal ECS CPU

### Downstream dependency outage

Correlates:

- HTTP 503 errors
- slow downstream trace
- retry behavior
- normal database/compute signals

### Worker CPU saturation

Correlates:

- high ECS CPU
- event-loop delay
- slow worker span
- growing queue depth
- healthy PostgreSQL signals

## Run locally

Vite 8 requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## AI gateway design

The repository includes:

```text
api/analyze-incident.mjs
```

This Vercel serverless function calls the OpenAI Responses API. The frontend
intentionally does **not** accept an OpenAI API key.

Configure:

```env
VITE_AI_GATEWAY_URL=/api/analyze-incident
```

The frontend sends:

```json
{
  "task": "incident-analysis",
  "prompt": "...evidence-constrained prompt...",
  "incidentId": "INC-2401"
}
```

Expected JSON response:

```json
{
  "executiveSummary": "Requests slowed after database connection pressure increased.",
  "likelyRootCause": "PostgreSQL connection saturation",
  "confidence": "High",
  "reasoning": [
    "Connection utilization exceeded threshold.",
    "Application logs report connection acquisition timeouts."
  ],
  "nextSteps": [
    "Inspect active sessions.",
    "Review long-running transactions."
  ]
}
```

For Vercel deployment, add this project environment variable:

```text
OPENAI_API_KEY
```

Optional:

```text
OPENAI_MODEL=gpt-5.6
```

The browser calls `/api/analyze-incident`; the secret remains in the Vercel
server-side environment.

## Security

Never place an OpenAI API key in:

```text
VITE_OPENAI_API_KEY
```

or any other Vite-exposed client environment variable.

Values exposed to frontend JavaScript are visible to the user.

Keep provider secrets in a server-side environment variable such as:

```text
OPENAI_API_KEY
```

and call the model from a backend/serverless function.

## Incident JSON shape

```json
{
  "incidentId": "INC-2401",
  "title": "Backup API latency",
  "startedAt": "2026-08-23T05:02:00Z",
  "summary": "...",
  "metrics": [],
  "logs": [],
  "spans": [],
  "notes": []
}
```

A sanitized example is included in:

```text
sample-data/db-connection-saturation.json
```

## Design principle: evidence before AI

The prompt explicitly instructs the model not to invent missing metrics, logs,
deployments, queries, or infrastructure state.

The UI also distinguishes:

- observed evidence
- locally generated hypotheses
- counter-signals
- AI-generated conclusions

This makes the project more than a generic LLM wrapper.

## Suggested v0.2

- healthy-vs-incident baseline comparison
- service dependency graph
- trace/log correlation by trace ID
- anomaly trend charts
- incident chat grounded only in selected evidence
- AI confidence vs local-engine confidence
- editable runbook library
- postmortem generator
- serverless OpenAI gateway example
- unit tests for correlation rules


## Vercel deployment

1. Push the repository to GitHub.
2. Import it into Vercel.
3. Add `OPENAI_API_KEY` under Project Settings → Environment Variables.
4. Optionally add `OPENAI_MODEL=gpt-5.6`.
5. Deploy.
6. Open the AI panel and run an analysis.

The normal incident-correlation UI works even if `OPENAI_API_KEY` is not set.
Only the optional AI request will return a configuration error.

## AI implementation

The included function uses the OpenAI JavaScript SDK and the Responses API:

```text
client.responses.create(...)
```

The model receives only the evidence-constrained prompt assembled by the
frontend correlation layer rather than unrestricted raw application context.
