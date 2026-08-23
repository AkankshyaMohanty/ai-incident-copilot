import type { BaselineComparison as Comparison } from "../types";
import Icon from "./Icon";

function signed(value: number, digits = 0) {
  const formatted = Math.abs(value).toFixed(digits);
  return `${value > 0 ? "+" : value < 0 ? "-" : ""}${formatted}`;
}

export default function BaselineComparison({
  comparison,
  label,
}: {
  comparison?: Comparison;
  label?: string;
}) {
  if (!comparison) {
    return (
      <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="font-bold text-slate-800">No healthy baseline supplied</p>
        <p className="mt-2 text-sm text-slate-500">
          Add a baseline snapshot to compare healthy and incident metrics/spans.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-cyan-50 text-cyan-700">
          <Icon name="activity" size={18} />
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-700">
            Healthy vs incident
          </p>
          <h2 className="mt-1 font-bold text-slate-950">
            {label || "Baseline regression analysis"}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Shows what changed relative to a known healthy snapshot.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Metric deltas
          </p>
          <div className="mt-3 space-y-2">
            {comparison.metricDeltas
              .sort(
                (a, b) =>
                  Math.abs(b.deltaPercent ?? b.delta) -
                  Math.abs(a.deltaPercent ?? a.delta),
              )
              .map((item) => (
                <div
                  key={`${item.service}-${item.name}`}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {item.name}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {item.service || "unknown service"}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        item.delta > 0
                          ? "text-red-600"
                          : item.delta < 0
                            ? "text-emerald-600"
                            : "text-slate-500"
                      }`}
                    >
                      {item.deltaPercent !== undefined
                        ? `${signed(item.deltaPercent, 1)}%`
                        : signed(item.delta)}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-white p-2">
                      <span className="text-slate-400">Healthy</span>
                      <p className="mt-1 font-bold text-slate-800">
                        {item.baselineValue}
                        {item.unit}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white p-2">
                      <span className="text-slate-400">Incident</span>
                      <p className="mt-1 font-bold text-slate-800">
                        {item.incidentValue}
                        {item.unit}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Trace regressions
          </p>
          <div className="mt-3 space-y-2">
            {comparison.spanDeltas
              .sort((a, b) => b.deltaMs - a.deltaMs)
              .map((item) => (
                <div
                  key={`${item.service}-${item.operation}`}
                  className="rounded-2xl border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-800">
                        {item.service}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-slate-400">
                        {item.operation}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-bold ${
                        item.deltaMs > 0
                          ? "text-red-600"
                          : "text-emerald-600"
                      }`}
                    >
                      {item.deltaMs >= 0 ? "+" : ""}
                      {(item.deltaMs / 1000).toFixed(2)}s
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-cyan-600"
                      style={{
                        width: `${Math.min(
                          Math.max(
                            (item.incidentDurationMs /
                              Math.max(
                                item.incidentDurationMs,
                                item.baselineDurationMs,
                              )) *
                              100,
                            3,
                          ),
                          100,
                        )}%`,
                      }}
                    />
                  </div>
                  {item.statusChanged && (
                    <p className="mt-2 text-[11px] font-bold text-red-600">
                      Span status changed during incident
                    </p>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </section>
  );
}
