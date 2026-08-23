import { useState } from "react";
import type {
  AiGatewayResponse,
  IncidentAnalysis,
  IncidentInput,
} from "../types";
import { requestAiAnalysis } from "../lib/aiGateway";
import { buildIncidentPrompt } from "../lib/promptBuilder";
import Icon from "./Icon";

export default function AiPanel({
  incident,
  analysis,
}: {
  incident: IncidentInput;
  analysis: IncidentAnalysis;
}) {
  const defaultGateway =
    (import.meta.env.VITE_AI_GATEWAY_URL as string | undefined) ?? "/api/analyze-incident";
  const [gatewayUrl, setGatewayUrl] = useState(defaultGateway);
  const [response, setResponse] = useState<AiGatewayResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const prompt = buildIncidentPrompt(incident, analysis);

  async function run() {
    setLoading(true);
    setError("");
    try {
      setResponse(await requestAiAnalysis(gatewayUrl, incident, analysis));
    } catch (runError) {
      setError(
        runError instanceof Error ? runError.message : "AI analysis failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyPrompt() {
    await navigator.clipboard.writeText(prompt);
  }

  return (
    <section className="rounded-3xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-violet-600 text-white shadow-lg shadow-violet-600/20">
            <Icon name="brain" size={21} />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-600">
              Optional AI reasoning layer
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-950">
              Ask an AI gateway to review the normalized evidence
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              The browser sends a structured, evidence-constrained prompt to
              your server-side gateway. No API key is accepted or stored in this
              frontend.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto_auto]">
        <input
          className="rounded-xl border border-violet-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
          placeholder="/api/analyze-incident"
          value={gatewayUrl}
          onChange={(event) => setGatewayUrl(event.target.value)}
        />
        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={loading}
          onClick={() => void run()}
        >
          <Icon name="spark" size={16} />
          {loading ? "Analyzing..." : "Run AI analysis"}
        </button>
        <button
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 hover:bg-violet-50"
          onClick={() => setShowPrompt((value) => !value)}
        >
          Prompt
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {showPrompt && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Evidence-constrained prompt
            </p>
            <button
              className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700"
              onClick={() => void copyPrompt()}
            >
              <Icon name="copy" size={13} />
              Copy
            </button>
          </div>
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-2xl bg-slate-950 p-4 text-[11px] leading-5 text-slate-200">
            {prompt}
          </pre>
        </div>
      )}

      {response && (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-violet-100 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-600">
              AI executive summary
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-700">
              {response.executiveSummary}
            </p>

            <p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Likely root cause
            </p>
            <p className="mt-2 text-sm font-bold text-slate-950">
              {response.likelyRootCause}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {response.confidence} confidence
            </p>
          </div>

          <div className="rounded-2xl border border-violet-100 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-600">
              Next steps
            </p>
            <div className="mt-3 space-y-2">
              {response.nextSteps.map((step) => (
                <div key={step} className="flex gap-2">
                  <Icon
                    name="check"
                    size={14}
                    className="mt-0.5 shrink-0 text-emerald-600"
                  />
                  <p className="text-xs leading-5 text-slate-600">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
