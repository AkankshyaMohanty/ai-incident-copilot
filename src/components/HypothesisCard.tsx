import type { Evidence, Hypothesis } from "../types";
import Icon from "./Icon";

const confidenceStyle = {
  High: "bg-red-50 text-red-700",
  Medium: "bg-amber-50 text-amber-700",
  Low: "bg-slate-100 text-slate-600",
};

export default function HypothesisCard({
  hypothesis,
  evidence,
}: {
  hypothesis: Hypothesis;
  evidence: Evidence[];
}) {
  const matched = hypothesis.evidenceIds
    .map((id) => evidence.find((item) => item.id === id))
    .filter((item): item is Evidence => Boolean(item));

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-violet-600">
            Hypothesis #{hypothesis.rank}
          </p>
          <h3 className="mt-2 text-xl font-bold tracking-tight text-slate-950">
            {hypothesis.title}
          </h3>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            {hypothesis.summary}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${confidenceStyle[hypothesis.confidence]}`}
          >
            {hypothesis.confidence} confidence
          </span>
          <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
            {hypothesis.score}/100
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Evidence
          </p>
          <div className="mt-3 space-y-2">
            {matched.map((item) => (
              <div key={item.id} className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-bold text-slate-800">{item.title}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {item.detail}
                </p>
              </div>
            ))}
            {!matched.length && (
              <p className="text-xs leading-5 text-slate-400">
                Weak direct evidence; treat this as a low-confidence lead.
              </p>
            )}
          </div>
        </section>

        <section>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Likely failure chain
          </p>
          <div className="mt-3 space-y-2">
            {hypothesis.causalChain.map((step, index) => (
              <div key={step} className="flex gap-2">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-violet-100 text-[10px] font-bold text-violet-700">
                  {index + 1}
                </span>
                <p className="text-xs leading-5 text-slate-600">{step}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
            Investigation
          </p>
          <div className="mt-3 space-y-2">
            {hypothesis.investigationSteps.map((step) => (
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
        </section>
      </div>

      {!!hypothesis.counterSignals.length && (
        <section className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            Counter-signals considered
          </p>
          {hypothesis.counterSignals.map((signal) => (
            <p key={signal} className="mt-2 text-xs leading-5 text-blue-800">
              {signal}
            </p>
          ))}
        </section>
      )}
    </article>
  );
}
