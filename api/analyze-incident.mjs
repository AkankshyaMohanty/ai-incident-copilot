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

  if (!prompt || prompt.length > 30000) {
    return response.status(400).json({
      error: "A non-empty prompt under 30,000 characters is required.",
    });
  }

  try {
    const result = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5.6",
      input: [
        {
          role: "system",
          content:
            "You analyze production incidents. Stay grounded in supplied evidence. Return only valid JSON and do not wrap it in Markdown.",
        },
        {
          role: "user",
          content: `${prompt}

Return exactly this JSON shape:
{
  "executiveSummary": "short evidence-grounded summary",
  "likelyRootCause": "single most likely hypothesis or insufficient evidence",
  "confidence": "High|Medium|Low",
  "reasoning": ["reason 1", "reason 2"],
  "nextSteps": ["step 1", "step 2"]
}`,
        },
      ],
    });

    const raw = stripCodeFence(result.output_text || "");
    const parsed = JSON.parse(raw);

    return response.status(200).json({
      executiveSummary:
        typeof parsed.executiveSummary === "string"
          ? parsed.executiveSummary
          : "AI analysis completed.",
      likelyRootCause:
        typeof parsed.likelyRootCause === "string"
          ? parsed.likelyRootCause
          : "Insufficient evidence",
      confidence: validConfidence(parsed.confidence),
      reasoning: Array.isArray(parsed.reasoning)
        ? parsed.reasoning.filter((item) => typeof item === "string").slice(0, 8)
        : [],
      nextSteps: Array.isArray(parsed.nextSteps)
        ? parsed.nextSteps.filter((item) => typeof item === "string").slice(0, 8)
        : [],
    });
  } catch (error) {
    console.error("AI incident analysis failed:", error);
    return response.status(500).json({
      error: "AI incident analysis failed.",
    });
  }
}
