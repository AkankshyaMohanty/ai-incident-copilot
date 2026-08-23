import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function stripCodeFence(text) {
  const trimmed = text.trim();
  if (!trimmed.startsWith("```")) return trimmed;
  return trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

function validConfidence(value) {
  return ["High", "Medium", "Low"].includes(value) ? value : "Low";
}

function safeStrings(value, max = 10) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === "string").slice(0, max)
    : [];
}

function taskContract(task) {
  if (task === "incident-chat") {
    return {
      instructions:
        "Answer the user's incident question using only supplied evidence. If missing, say what evidence is required.",
      shape: `{
  "answer": "evidence-grounded answer",
  "evidenceUsed": ["metric-0", "log-1"],
  "confidence": "High|Medium|Low",
  "followUps": ["optional next question"]
}`,
    };
  }

  if (task === "postmortem") {
    return {
      instructions:
        "Draft a blameless postmortem. Preserve uncertainty and put unsupported items in unknowns.",
      shape: `{
  "title": "short incident title",
  "executiveSummary": "summary",
  "impact": ["supported impact statement"],
  "timeline": [{"time": "timestamp or relative time", "event": "event"}],
  "rootCause": "supported root cause or unresolved hypothesis",
  "rootCauseConfidence": "High|Medium|Low",
  "contributingFactors": ["factor"],
  "detection": ["detection observation"],
  "resolution": ["resolution observation or not supplied"],
  "actionItems": [{
    "priority": "P0|P1|P2",
    "action": "engineering action",
    "ownerRole": "role not a person's name",
    "rationale": "why"
  }],
  "unknowns": ["missing fact"]
}`,
    };
  }

  return {
    instructions:
      "Analyze the incident and provide the most likely evidence-grounded root cause and next investigation steps.",
    shape: `{
  "executiveSummary": "short evidence-grounded summary",
  "likelyRootCause": "single most likely hypothesis or insufficient evidence",
  "confidence": "High|Medium|Low",
  "reasoning": ["reason 1", "reason 2"],
  "nextSteps": ["step 1", "step 2"]
}`,
  };
}

function normalize(task, parsed) {
  if (task === "incident-chat") {
    return {
      answer:
        typeof parsed.answer === "string"
          ? parsed.answer
          : "The supplied evidence is insufficient to answer confidently.",
      evidenceUsed: safeStrings(parsed.evidenceUsed, 12),
      confidence: validConfidence(parsed.confidence),
      followUps: safeStrings(parsed.followUps, 6),
    };
  }

  if (task === "postmortem") {
    return {
      title:
        typeof parsed.title === "string" ? parsed.title : "Incident Postmortem",
      executiveSummary:
        typeof parsed.executiveSummary === "string"
          ? parsed.executiveSummary
          : "Postmortem draft generated from supplied incident evidence.",
      impact: safeStrings(parsed.impact, 12),
      timeline: Array.isArray(parsed.timeline)
        ? parsed.timeline
            .filter(
              (item) =>
                item &&
                typeof item.time === "string" &&
                typeof item.event === "string",
            )
            .slice(0, 20)
        : [],
      rootCause:
        typeof parsed.rootCause === "string"
          ? parsed.rootCause
          : "Root cause remains unconfirmed.",
      rootCauseConfidence: validConfidence(parsed.rootCauseConfidence),
      contributingFactors: safeStrings(parsed.contributingFactors, 12),
      detection: safeStrings(parsed.detection, 12),
      resolution: safeStrings(parsed.resolution, 12),
      actionItems: Array.isArray(parsed.actionItems)
        ? parsed.actionItems
            .filter(
              (item) =>
                item &&
                ["P0", "P1", "P2"].includes(item.priority) &&
                typeof item.action === "string" &&
                typeof item.ownerRole === "string" &&
                typeof item.rationale === "string",
            )
            .slice(0, 12)
        : [],
      unknowns: safeStrings(parsed.unknowns, 12),
    };
  }

  return {
    executiveSummary:
      typeof parsed.executiveSummary === "string"
        ? parsed.executiveSummary
        : "AI analysis completed.",
    likelyRootCause:
      typeof parsed.likelyRootCause === "string"
        ? parsed.likelyRootCause
        : "Insufficient evidence",
    confidence: validConfidence(parsed.confidence),
    reasoning: safeStrings(parsed.reasoning, 8),
    nextSteps: safeStrings(parsed.nextSteps, 8),
  };
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    return response.status(405).json({
      error: "Method not allowed. Use POST.",
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    return response.status(503).json({
      error: "OPENAI_API_KEY is not configured on the server.",
    });
  }

  const body = request.body ?? {};
  const prompt = typeof body.prompt === "string" ? body.prompt : "";
  const task =
    body.task === "incident-chat" || body.task === "postmortem"
      ? body.task
      : "incident-analysis";

  if (!prompt || prompt.length > 45000) {
    return response.status(400).json({
      error: "A non-empty prompt under 45,000 characters is required.",
    });
  }

  const contract = taskContract(task);

  try {
    const result = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.6",
      store: false,
      input: [
        {
          role: "system",
          content: `You are a senior production incident investigator.
Stay grounded in supplied evidence.
Do not invent facts.
${contract.instructions}
Return only valid JSON and do not wrap it in Markdown.`,
        },
        {
          role: "user",
          content: `${prompt}

Return exactly this JSON shape:
${contract.shape}`,
        },
      ],
    });

    const raw = stripCodeFence(result.output_text || "");
    const parsed = JSON.parse(raw);

    return response.status(200).json(normalize(task, parsed));
  } catch (error) {
    console.error(`SignalPilot ${task} failed:`, error);
    return response.status(500).json({
      error: `AI ${task} failed.`,
    });
  }
}
