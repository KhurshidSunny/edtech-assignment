import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";

import { apiError, apiSuccess } from "@/lib/api/response";
import { requireUserId } from "@/lib/api/require-user";
import { summarizeSchema } from "@/lib/validators/ai";

function getAiErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    if (error.message.includes("401") || error.message.includes("invalid api key")) {
      return "Groq API key is invalid. Check GROQ_API_KEY in your .env file.";
    }

    return error.message;
  }

  return "Could not summarize the selected text";
}

export async function POST(request: Request) {
  const authResult = await requireUserId();
  if ("response" in authResult) {
    return authResult.response;
  }

  const apiKey = process.env.GROQ_API_KEY?.trim();

  if (!apiKey) {
    return apiError(
      "CONFIG_ERROR",
      "AI summarization is not configured. Set GROQ_API_KEY in your .env file.",
      503,
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = summarizeSchema.safeParse(body);

    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid input",
        400,
      );
    }

    const groq = createGroq({ apiKey });

    const { text } = await generateText({
      model: groq("llama-3.1-8b-instant"),
      prompt: `Summarize the text inside the triple quotes in 2-3 concise sentences. Use only that text.\n\n"""${parsed.data.text}"""`,
    });

    const summary = text.trim();

    if (!summary) {
      return apiError("INTERNAL_ERROR", "The AI returned an empty summary", 500);
    }

    return apiSuccess({ summary });
  } catch (error) {
    return apiError("INTERNAL_ERROR", getAiErrorMessage(error), 500);
  }
}
