import { useState } from "react";
import { requestAiChat } from "../lib/aiGateway";
import type {
  ChatMessage,
  IncidentAnalysis,
  IncidentInput,
} from "../types";
import Icon from "./Icon";

const suggestions = [
  "What evidence most strongly supports the top hypothesis?",
  "What evidence argues against database saturation?",
  "What should I check in the next 10 minutes?",
  "What important evidence is still missing?",
];

export default function IncidentChat({
  incident,
  analysis,
  gatewayUrl,
}: {
  incident: IncidentInput;
  analysis: IncidentAnalysis;
  gatewayUrl: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function send(text = question) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      content: trimmed,
    };

    const history = [...messages, userMessage];
    setMessages(history);
    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const result = await requestAiChat(
        gatewayUrl,
        incident,
        analysis,
        history,
        trimmed,
      );
      const evidenceLine = result.evidenceUsed.length
        ? `\n\nEvidence: ${result.evidenceUsed.join(", ")}`
        : "";
      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: `${result.answer}${evidenceLine}`,
        },
      ]);
    } catch (chatError) {
      setError(
        chatError instanceof Error ? chatError.message : "Incident chat failed.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-3xl border border-violet-200 bg-white shadow-sm">
      <div className="border-b border-violet-100 p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-violet-100 text-violet-700">
            <Icon name="brain" size={18} />
          </span>
          <div>
            <h2 className="font-bold text-slate-950">Incident chat</h2>
            <p className="mt-1 text-xs text-slate-500">
              Questions are grounded only in the current incident package.
            </p>
          </div>
        </div>
      </div>

      <div className="max-h-[440px] space-y-3 overflow-y-auto p-5">
        {!messages.length && (
          <div className="rounded-2xl bg-violet-50 p-4 text-sm leading-6 text-violet-900">
            Ask about evidence, competing hypotheses, missing telemetry, or the
            next investigation step.
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`rounded-2xl p-3 text-sm leading-6 ${
              message.role === "user"
                ? "ml-8 bg-slate-950 text-white"
                : "mr-8 bg-slate-100 text-slate-700"
            }`}
          >
            {message.content}
          </div>
        ))}

        {loading && (
          <div className="mr-8 rounded-2xl bg-slate-100 p-3 text-sm text-slate-500">
            Reviewing incident evidence...
          </div>
        )}
      </div>

      <div className="border-t border-slate-100 p-5">
        <div className="mb-3 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              className="rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-[11px] font-semibold text-violet-700 hover:bg-violet-100"
              onClick={() => void send(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-50"
            placeholder="Ask about this incident..."
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void send();
            }}
          />
          <button
            className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-50"
            disabled={loading || !question.trim()}
            onClick={() => void send()}
          >
            Ask
          </button>
        </div>

        {error && (
          <p className="mt-3 text-xs font-medium text-red-600">{error}</p>
        )}
      </div>
    </section>
  );
}
