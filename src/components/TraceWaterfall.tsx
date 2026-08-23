import type { SpanSignal } from "../types";

export default function TraceWaterfall({ spans }: { spans: SpanSignal[] }) {
  if (!spans.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
        No trace spans supplied.
      </div>
    );
  }

  const max = Math.max(...spans.map((span) => span.durationMs), 1);

  return (
    <div className="space-y-3">
      {[...spans]
        .sort((a, b) => b.durationMs - a.durationMs)
        .map((span) => (
          <div key={span.spanId} className="rounded-2xl border border-slate-100 p-3">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-slate-800">
                  {span.service}
                </p>
                <p className="mt-1 truncate text-[11px] text-slate-500">
                  {span.operation}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs font-bold text-slate-800">
                  {span.durationMs >= 1000
                    ? `${(span.durationMs / 1000).toFixed(2)}s`
                    : `${span.durationMs.toFixed(0)}ms`}
                </p>
                <p
                  className={`mt-1 text-[10px] font-bold ${
                    span.status === "ERROR"
                      ? "text-red-600"
                      : "text-emerald-600"
                  }`}
                >
                  {span.status}
                </p>
              </div>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full ${
                  span.status === "ERROR" ? "bg-red-500" : "bg-violet-500"
                }`}
                style={{
                  width: `${Math.max((span.durationMs / max) * 100, 2)}%`,
                }}
              />
            </div>
          </div>
        ))}
    </div>
  );
}
