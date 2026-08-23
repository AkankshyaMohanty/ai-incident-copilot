import { useState } from "react";
import { requestPostmortem } from "../lib/aiGateway";
import type {
  IncidentAnalysis,
  IncidentInput,
  PostmortemResponse,
} from "../types";
import Icon from "./Icon";

function toMarkdown(report: PostmortemResponse) {
  const lines = [
    `# ${report.title}`,
    "",
    "## Executive Summary",
    report.executiveSummary,
    "",
    "## Impact",
    ...report.impact.map((item) => `- ${item}`),
    "",
    "## Timeline",
    ...report.timeline.map((item) => `- **${item.time}** — ${item.event}`),
    "",
    "## Root Cause",
    `${report.rootCause} (${report.rootCauseConfidence} confidence)`,
    "",
    "## Contributing Factors",
    ...report.contributingFactors.map((item) => `- ${item}`),
    "",
    "## Detection",
    ...report.detection.map((item) => `- ${item}`),
    "",
    "## Resolution",
    ...report.resolution.map((item) => `- ${item}`),
    "",
    "## Action Items",
    ...report.actionItems.map(
      (item) =>
        `- **${item.priority}** — ${item.action} — _${item.ownerRole}_ — ${item.rationale}`,
    ),
    "",
    "## Unknowns / Follow-up",
    ...report.unknowns.map((item) => `- ${item}`),
    "",
  ];

  return lines.join("\n");
}

export default function PostmortemPanel({
  incident,
  analysis,
  gatewayUrl,
}: {
  incident: IncidentInput;
  analysis: IncidentAnalysis;
  gatewayUrl: string;
}) {
  const [report, setReport] = useState<PostmortemResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setLoading(true);
    setError("");
    try {
      setReport(await requestPostmortem(gatewayUrl, incident, analysis));
    } catch (generationError) {
      setError(
        generationError instanceof Error
          ? generationError.message
          : "Postmortem generation failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  function downloadMarkdown() {
    if (!report) return;
    const blob = new Blob([toMarkdown(report)], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${incident.incidentId.toLowerCase()}-postmortem.md`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-600">
            AI artifact
          </p>
          <h2 className="mt-1 font-bold text-slate-950">
            Blameless incident postmortem
          </h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
            Generates a structured draft while preserving unknowns instead of
            filling gaps with invented facts.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-50"
            disabled={loading}
            onClick={() => void generate()}
          >
            {loading ? "Generating..." : report ? "Regenerate" : "Generate postmortem"}
          </button>
          {report && (
            <button
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              onClick={downloadMarkdown}
            >
              <Icon name="download" size={15} />
              Markdown
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-2xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {report && (
        <div className="mt-5 space-y-5">
          <div className="rounded-2xl bg-slate-950 p-5 text-white">
            <h3 className="text-lg font-bold">{report.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {report.executiveSummary}
            </p>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <PostmortemList title="Impact" items={report.impact} />
            <PostmortemList
              title={`Root cause · ${report.rootCauseConfidence}`}
              items={[report.rootCause]}
            />
            <PostmortemList
              title="Contributing factors"
              items={report.contributingFactors}
            />
            <PostmortemList title="Unknowns" items={report.unknowns} />
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Action items
            </p>
            <div className="mt-3 space-y-2">
              {report.actionItems.map((item, index) => (
                <div
                  key={`${item.priority}-${index}`}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
                      {item.priority}
                    </span>
                    <p className="text-sm font-bold text-slate-800">
                      {item.action}
                    </p>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Owner role: {item.ownerRole}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {item.rationale}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function PostmortemList({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <section className="rounded-2xl border border-slate-100 p-4">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
        {title}
      </p>
      <div className="mt-3 space-y-2">
        {items.map((item, index) => (
          <p key={`${item}-${index}`} className="text-sm leading-6 text-slate-600">
            • {item}
          </p>
        ))}
        {!items.length && (
          <p className="text-sm text-slate-400">No supported statement.</p>
        )}
      </div>
    </section>
  );
}
