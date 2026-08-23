import { useMemo, useState } from "react";
import AiPanel from "./components/AiPanel";
import BaselineComparison from "./components/BaselineComparison";
import HypothesisCard from "./components/HypothesisCard";
import Icon from "./components/Icon";
import IncidentChat from "./components/IncidentChat";
import MetricCard from "./components/MetricCard";
import PostmortemPanel from "./components/PostmortemPanel";
import TraceWaterfall from "./components/TraceWaterfall";
import { examples, starterIncident } from "./data/examples";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { analyzeIncident, parseIncident } from "./lib/analyzer";
import type { IncidentInput, Severity } from "./types";

const severityStyles: Record<Severity, string> = {
  Critical: "bg-red-50 text-red-700",
  High: "bg-orange-50 text-orange-700",
  Medium: "bg-amber-50 text-amber-700",
  Low: "bg-emerald-50 text-emerald-700",
};

function exportReport(incident: IncidentInput) {
  const analysis = analyzeIncident(incident);
  const blob = new Blob(
    [
      JSON.stringify(
        {
          generatedAt: new Date().toISOString(),
          incident,
          analysis,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${incident.incidentId.toLowerCase()}-analysis.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [input, setInput] = useLocalStorage(
    "signalpilot.v2.incident",
    starterIncident,
  );
  const [activeText, setActiveText] = useState(input);
  const [selectedExample, setSelectedExample] = useState(examples[0].id);
  const [activeTab, setActiveTab] = useState<
    "investigate" | "compare" | "chat" | "postmortem"
  >("investigate");
  const gatewayUrl =
    (import.meta.env.VITE_AI_GATEWAY_URL as string | undefined) ??
    "/api/analyze-incident";

  const parsed = useMemo(() => {
    try {
      const incident = parseIncident(activeText);
      return { incident, error: "" };
    } catch (error) {
      return {
        incident: null,
        error: error instanceof Error ? error.message : "Invalid incident JSON.",
      };
    }
  }, [activeText]);

  const analysis = useMemo(
    () => (parsed.incident ? analyzeIncident(parsed.incident) : null),
    [parsed.incident],
  );

  function analyze() {
    try {
      const pretty = JSON.stringify(JSON.parse(input), null, 2);
      setInput(pretty);
      setActiveText(pretty);
    } catch {
      setActiveText(input);
    }
  }

  function loadExample(id: string) {
    const selected = examples.find((item) => item.id === id) ?? examples[0];
    const text = JSON.stringify(selected.incident, null, 2);
    setSelectedExample(id);
    setInput(text);
    setActiveText(text);
    setActiveTab("investigate");
  }

  async function importFile(file: File) {
    const text = await file.text();
    setInput(text);
    setActiveText(text);
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-slate-950 text-white shadow-lg shadow-slate-950/15">
              <Icon name="brain" size={22} />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-lg font-bold tracking-tight text-slate-950">
                  SignalPilot
                </p>
                <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                  v0.2 AI
                </span>
              </div>
              <p className="text-xs text-slate-500">Incident Copilot</p>
            </div>
          </div>

          {parsed.incident && (
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              onClick={() => exportReport(parsed.incident!)}
            >
              <Icon name="download" size={16} />
              Export report
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
            AI-assisted production engineering
          </p>
          <h1 className="mt-2 max-w-5xl text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Investigate, compare, question, and document one production incident.
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500 sm:text-base">
            SignalPilot v0.2 adds healthy-baseline regression analysis,
            evidence-grounded incident chat, and blameless AI postmortem
            generation on top of the deterministic correlation engine.
          </p>
        </section>

        <div className="mt-7 grid items-start gap-6 xl:grid-cols-[420px_minmax(0,1fr)]">
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-6">
            <div className="border-b border-slate-100 p-5">
              <h2 className="font-bold text-slate-950">Incident input</h2>
              <p className="mt-1 text-xs text-slate-500">
                Use sanitized telemetry and operational evidence.
              </p>
            </div>

            <div className="border-b border-slate-100 p-5">
              <label className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                Scenario
              </label>
              <select
                className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
                value={selectedExample}
                onChange={(event) => loadExample(event.target.value)}
              >
                {examples.map((example) => (
                  <option key={example.id} value={example.id}>
                    {example.name}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs leading-5 text-slate-400">
                {examples.find((item) => item.id === selectedExample)?.description}
              </p>
            </div>

            <div className="p-5">
              <textarea
                className="min-h-[540px] w-full resize-y rounded-2xl border border-slate-800 bg-slate-950 p-4 font-mono text-[11px] leading-5 text-slate-200 outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100"
                spellCheck={false}
                value={input}
                onChange={(event) => setInput(event.target.value)}
              />

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-600/20 hover:bg-violet-700"
                  onClick={analyze}
                >
                  <Icon name="play" size={16} />
                  Analyze incident
                </button>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <Icon name="upload" size={16} />
                  Upload JSON
                  <input
                    type="file"
                    className="hidden"
                    accept=".json,application/json"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void importFile(file);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
          </section>

          <div className="min-w-0 space-y-6">
            {parsed.error || !parsed.incident || !analysis ? (
              <section className="rounded-3xl border border-red-100 bg-red-50 p-6">
                <div className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-red-100 text-red-700">
                    <Icon name="alert" size={18} />
                  </span>
                  <div>
                    <h2 className="font-bold text-red-950">
                      Incident JSON could not be analyzed
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-red-700">
                      {parsed.error}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <>
                <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${severityStyles[analysis.severity]}`}
                        >
                          {analysis.severity}
                        </span>
                        <span className="text-xs font-semibold text-slate-400">
                          {parsed.incident.incidentId}
                        </span>
                      </div>
                      <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
                        {parsed.incident.title}
                      </h2>
                      <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                        {parsed.incident.summary}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-slate-950 px-5 py-4 text-white">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-violet-300">
                        System health
                      </p>
                      <p className="mt-1 text-3xl font-bold">
                        {analysis.healthScore}
                      </p>
                      <p className="text-xs text-slate-400">/ 100</p>
                    </div>
                  </div>
                </section>

                <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <MetricCard
                    label="Affected services"
                    value={analysis.affectedServices.length}
                    note={analysis.affectedServices.slice(0, 3).join(", ")}
                    icon="activity"
                  />
                  <MetricCard
                    label="Errors / warnings"
                    value={`${analysis.errorCount} / ${analysis.warningCount}`}
                    note="Correlated application logs"
                    icon="logs"
                  />
                  <MetricCard
                    label="Trace spans"
                    value={parsed.incident.spans.length}
                    note={
                      analysis.slowestSpan
                        ? `Slowest: ${analysis.slowestSpan.service}`
                        : "No trace data"
                    }
                    icon="trace"
                  />
                  <MetricCard
                    label="Evidence signals"
                    value={analysis.evidence.length}
                    note="Normalized anomalies and failures"
                    icon="database"
                  />
                </section>

                <section className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
                  <Tab
                    active={activeTab === "investigate"}
                    label="Investigate"
                    onClick={() => setActiveTab("investigate")}
                  />
                  <Tab
                    active={activeTab === "compare"}
                    label="Healthy vs incident"
                    onClick={() => setActiveTab("compare")}
                  />
                  <Tab
                    active={activeTab === "chat"}
                    label="Incident chat"
                    onClick={() => setActiveTab("chat")}
                  />
                  <Tab
                    active={activeTab === "postmortem"}
                    label="Postmortem"
                    onClick={() => setActiveTab("postmortem")}
                  />
                </section>

                {activeTab === "investigate" && (
                  <>
                    <section>
                      <div className="mb-4 flex items-center gap-2">
                        <Icon
                          name="spark"
                          size={18}
                          className="text-violet-600"
                        />
                        <h2 className="font-bold text-slate-950">
                          Ranked root-cause hypotheses
                        </h2>
                      </div>

                      <div className="space-y-4">
                        {analysis.hypotheses.map((hypothesis) => (
                          <HypothesisCard
                            key={hypothesis.id}
                            hypothesis={hypothesis}
                            evidence={analysis.evidence}
                          />
                        ))}
                      </div>
                    </section>

                    <section className="grid gap-6 2xl:grid-cols-2">
                      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2">
                          <Icon
                            name="trace"
                            size={18}
                            className="text-violet-600"
                          />
                          <h2 className="font-bold text-slate-950">
                            Trace latency
                          </h2>
                        </div>
                        <div className="mt-5">
                          <TraceWaterfall spans={parsed.incident.spans} />
                        </div>
                      </div>

                      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2">
                          <Icon
                            name="logs"
                            size={18}
                            className="text-violet-600"
                          />
                          <h2 className="font-bold text-slate-950">
                            Incident timeline
                          </h2>
                        </div>

                        <div className="mt-5 space-y-3">
                          {analysis.timeline.map((item, index) => (
                            <div
                              key={`${item.timestamp}-${index}`}
                              className="flex gap-3"
                            >
                              <span
                                className={`mt-1.5 size-2 shrink-0 rounded-full ${
                                  item.tone === "danger"
                                    ? "bg-red-500"
                                    : item.tone === "warning"
                                      ? "bg-amber-500"
                                      : "bg-blue-500"
                                }`}
                              />
                              <div>
                                <p className="text-xs font-bold text-slate-800">
                                  {item.title}
                                </p>
                                <p className="mt-1 text-xs leading-5 text-slate-500">
                                  {item.detail}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {item.timestamp}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </section>

                    <AiPanel
                      incident={parsed.incident}
                      analysis={analysis}
                      gatewayUrl={gatewayUrl}
                    />
                  </>
                )}

                {activeTab === "compare" && (
                  <BaselineComparison
                    comparison={analysis.baselineComparison}
                    label={parsed.incident.baseline?.label}
                  />
                )}

                {activeTab === "chat" && (
                  <IncidentChat
                    incident={parsed.incident}
                    analysis={analysis}
                    gatewayUrl={gatewayUrl}
                  />
                )}

                {activeTab === "postmortem" && (
                  <PostmortemPanel
                    incident={parsed.incident}
                    analysis={analysis}
                    gatewayUrl={gatewayUrl}
                  />
                )}

                <section className="rounded-3xl border border-blue-100 bg-blue-50 p-5">
                  <div className="flex gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-blue-100 text-blue-700">
                      <Icon name="server" size={18} />
                    </span>
                    <div>
                      <h2 className="font-bold text-blue-950">
                        Evidence remains separate from AI output
                      </h2>
                      <p className="mt-1 text-sm leading-6 text-blue-800">
                        Local analysis, healthy-baseline deltas, AI hypotheses,
                        chat answers, and postmortem drafts remain distinct so
                        the UI does not blur observed telemetry with generated
                        conclusions.
                      </p>
                    </div>
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Tab({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-slate-950 text-white"
          : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
      }`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
