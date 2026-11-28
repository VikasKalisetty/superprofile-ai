import { GoogleGenAI, type Schema } from "@google/genai";

const requestTimeoutMs = 12_000;
const sarvamModel = "sarvam-105b";
const systemPrompt =
  "Return only valid JSON matching the requested structure. Do not include markdown, code fences, or commentary. Include every required field and satisfy all item counts and limits.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export class GeminiGenerationError extends Error {
  constructor() {
    super("The AI provider could not return a valid response.");
    this.name = "GeminiGenerationError";
  }
}

function getSarvamContent(value: unknown): string {
  if (!isRecord(value) || !Array.isArray(value.choices)) {
    throw new Error("Sarvam returned an invalid chat completion response.");
  }

  const firstChoice = value.choices[0];
  if (!isRecord(firstChoice) || !isRecord(firstChoice.message)) {
    throw new Error("Sarvam returned a completion without a message.");
  }

  if (typeof firstChoice.message.content !== "string") {
    const finishReason =
      typeof firstChoice.finish_reason === "string"
        ? firstChoice.finish_reason
        : "unknown";
    const messageFields = Object.keys(firstChoice.message).join(", ") || "none";
    throw new Error(
      `Sarvam returned no message content (finish_reason: ${finishReason}; message fields: ${messageFields}).`,
    );
  }

  return firstChoice.message.content;
}

async function generateWithSarvam(
  prompt: string,
  signal: AbortSignal,
  responseJsonSchema?: unknown,
): Promise<string> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("SARVAM_API_KEY is not configured.");
  }

  const response = await fetch("https://api.sarvam.ai/v1/chat/completions", {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: sarvamModel,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      reasoning_effort: "low",
      response_format: responseJsonSchema
        ? {
            type: "json_schema",
            json_schema: {
              name: "storefront_response",
              strict: true,
              schema: responseJsonSchema,
            },
          }
        : { type: "json_object" },
      max_tokens: 4096,
    }),
    signal,
  });
  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(`Sarvam API error (${response.status}): ${responseText}`);
  }

  const payload: unknown = JSON.parse(responseText);
  return getSarvamContent(payload);
}

async function generateWithGemini(
  prompt: string,
  signal: AbortSignal,
  responseSchema?: Schema,
): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY?.trim(),
  });
  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      systemInstruction: systemPrompt,
      abortSignal: signal,
      ...(responseSchema ? { responseSchema } : {}),
    },
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  return response.text;
}

export async function generateValidatedJson<T>(
  prompt: string,
  validate: (value: unknown) => T,
  retries = 0,
  responseSchema?: Schema,
  sarvamResponseJsonSchema?: unknown,
): Promise<T> {
  const configuredProvider = process.env.AI_PROVIDER?.trim().toLowerCase();
  const provider =
    configuredProvider ||
    (process.env.SARVAM_API_KEY?.trim() ? "sarvam" : "gemini");

  if (provider !== "sarvam" && provider !== "gemini") {
    throw new Error('AI_PROVIDER must be either "sarvam" or "gemini".');
  }

  let attempts = 0;

  while (attempts <= retries) {
    attempts += 1;

    try {
      const signal = AbortSignal.timeout(requestTimeoutMs);
      const responseText =
        provider === "sarvam"
          ? await generateWithSarvam(prompt, signal, sarvamResponseJsonSchema)
          : await generateWithGemini(prompt, signal, responseSchema);
      const value: unknown = JSON.parse(responseText);
      return validate(value);
    } catch (error) {
      console.error(`${provider} attempt failed:`, error);
      if (attempts > retries) {
        throw new GeminiGenerationError();
      }
    }
  }

  throw new GeminiGenerationError();
}
