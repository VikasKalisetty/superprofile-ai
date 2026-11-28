"use client";

import {
  ArrowRight,
  AtSign,
  Check,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import StorefrontStudio from "@/components/StorefrontStudio";
import { creatorLanguages, storefrontDataSchema } from "@/lib/schema";
import type { StorefrontData } from "@/lib/schema";

const audienceTiers = ["<5K", "5K–25K", "25K–100K"] as const;
const generationSteps = [
  "Analyzing your niche...",
  "Pricing products for Indian audiences...",
  "Writing your storefront...",
];
const sessionStorageKey = "superprofile-storefront-draft";

function getInstagramHandle(value: string): string {
  const input = value.trim();
  if (!input) return "";

  let handle = input;
  if (/instagram\.com/i.test(input)) {
    const url = new URL(
      input.startsWith("http://") || input.startsWith("https://")
        ? input
        : `https://${input}`,
    );
    if (url.hostname !== "instagram.com" && url.hostname !== "www.instagram.com") {
      throw new Error("Enter an Instagram profile URL or username.");
    }
    handle = url.pathname.split("/").filter(Boolean)[0] ?? "";
  }

  handle = handle.replace(/^@/, "");
  if (
    !/^[a-zA-Z0-9._]{1,30}$/.test(handle) ||
    handle.startsWith(".") ||
    handle.endsWith(".") ||
    handle.includes("..")
  ) {
    throw new Error("Enter a valid Instagram username or profile URL.");
  }

  return handle;
}

function getErrorMessage(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
  return undefined;
}

export default function Home() {
  const [instagramInput, setInstagramInput] = useState("");
  const [description, setDescription] = useState("");
  const [audienceTier, setAudienceTier] =
    useState<(typeof audienceTiers)[number]>("5K–25K");
  const [language, setLanguage] =
    useState<(typeof creatorLanguages)[number]>("English");
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [fallbackMessage, setFallbackMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [storefront, setStorefront] = useState<StorefrontData | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedDraft = sessionStorage.getItem(sessionStorageKey);
        if (!savedDraft) return;

        const parsed = storefrontDataSchema.safeParse(JSON.parse(savedDraft));
        if (parsed.success) setStorefront(parsed.data);
        else sessionStorage.removeItem(sessionStorageKey);
      } catch (error) {
        console.warn("Could not restore the saved storefront draft:", error);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isGenerating) return;

    const timer = window.setInterval(() => {
      setActiveStep((step) => Math.min(step + 1, generationSteps.length - 1));
    }, 2_500);

    return () => window.clearInterval(timer);
  }, [isGenerating]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setFallbackMessage("");

    let instagramHandle: string;
    try {
      instagramHandle = getInstagramHandle(instagramInput);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Enter a valid Instagram username or profile URL.",
      );
      return;
    }

    const creatorDescription = description.trim();
    if (!instagramHandle && !creatorDescription) return;

    setIsGenerating(true);
    setActiveStep(0);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instagramHandle: instagramHandle || undefined,
          description: creatorDescription || undefined,
          audienceTier,
          language,
        }),
      });

      const result: unknown = await response.json();

      if (
        response.ok &&
        typeof result === "object" &&
        result !== null &&
        "fallbackRequired" in result &&
        result.fallbackRequired === true &&
        "message" in result &&
        typeof result.message === "string"
      ) {
        setFallbackMessage(result.message);
        window.requestAnimationFrame(() => descriptionRef.current?.focus());
        return;
      }

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result) ??
            "We couldn't create your storefront right now. Please try again.",
        );
      }

      const validatedStorefront = storefrontDataSchema.safeParse(result);
      if (!validatedStorefront.success) {
        throw new Error(
          "The generated storefront was incomplete. Please try again.",
        );
      }

      try {
        sessionStorage.setItem(
          sessionStorageKey,
          JSON.stringify(validatedStorefront.data),
        );
      } catch (storageError) {
        console.warn("Could not save a backup of the storefront draft:", storageError);
      }

      setStorefront(validatedStorefront.data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function startOver() {
    setStorefront(null);
    setFallbackMessage("");
    setErrorMessage("");
    try {
      sessionStorage.removeItem(sessionStorageKey);
    } catch (error) {
      console.warn("Could not clear the saved storefront draft:", error);
    }
  }

  if (storefront) {
    return <StorefrontStudio data={storefront} onStartOver={startOver} />;
  }

  const canGenerate =
    (instagramInput.trim().length > 0 || description.trim().length > 0) &&
    !isGenerating;

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-8 sm:px-6 sm:py-12">
      <div
        aria-hidden="true"
        className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-1 opacity-90"
      >
        {[
          "photo-1517836357463-d25dfeac3438",
          "photo-1556911220-bff31c812dba",
          "photo-1554224155-6726b3ff858f",
          "photo-1558655146-d09347e92766",
          "photo-1521737711867-e3b97375f902",
          "photo-1497366754035-f200968a6e72",
        ].map((photo) => (
          <div
            key={photo}
            className="bg-cover bg-center"
            style={{
              backgroundImage: `url(https://images.unsplash.com/${photo}?auto=format&fit=crop&w=900&q=80)`,
            }}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm"
      />

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center">
        <div className="mb-6 flex items-center gap-2 text-sm font-semibold tracking-[0.2em] text-white sm:mb-8">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500">
            <Sparkles aria-hidden="true" size={17} />
          </span>
          SUPERPROFILE
        </div>

        <section className="w-full rounded-[2rem] bg-white p-5 shadow-[0_30px_100px_rgba(0,0,0,0.35)] sm:p-9">
          <div className="mb-7 text-center">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              <Sparkles aria-hidden="true" size={13} />
              YOUR CREATOR BUSINESS, STARTS HERE
            </span>
            <h1 className="mx-auto max-w-lg text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl">
              Turn your audience into a storefront in 60 seconds.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500 sm:text-base">
              Tell us what you create. We&apos;ll shape it into products your
              audience will love.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="instagram-handle"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Your Instagram profile
                <span className="ml-1 font-normal text-slate-400">
                  (optional)
                </span>
              </label>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-violet-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-violet-100">
                <AtSign
                  aria-hidden="true"
                  className="shrink-0 text-slate-400"
                  size={19}
                />
                <input
                  id="instagram-handle"
                  value={instagramInput}
                  onChange={(event) => {
                    setInstagramInput(event.target.value);
                    setErrorMessage("");
                    setFallbackMessage("");
                  }}
                  placeholder="@yourhandle or instagram.com/yourhandle"
                  autoComplete="url"
                  className="h-13 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                  aria-describedby="instagram-hint"
                />
              </div>
              <p id="instagram-hint" className="mt-1.5 text-xs text-slate-400">
                We&apos;ll use public profile details when available.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-[0.16em] text-slate-300">
              <span className="h-px flex-1 bg-slate-200" />
              or
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <div>
              <label
                htmlFor="creator-description"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Tell us what you create
                <span className="ml-1 font-normal text-slate-400">
                  (recommended)
                </span>
              </label>
              <textarea
                id="creator-description"
                ref={descriptionRef}
                value={description}
                onChange={(event) => {
                  setDescription(event.target.value);
                  setErrorMessage("");
                }}
                placeholder="Tell us what you create, teach, or talk about in 1–2 lines. For example: I teach home workouts and Indian vegetarian protein recipes to busy professionals."
                rows={4}
                maxLength={2_000}
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-100"
                aria-describedby="description-hint"
              />
              <p
                id="description-hint"
                className="mt-1.5 flex justify-between text-xs text-slate-400"
              >
                <span>A clear sentence helps us create better products.</span>
                <span>{description.length}/2000</span>
              </p>
            </div>

            {fallbackMessage && (
              <div
                role="status"
                className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
              >
                <span className="mt-0.5 shrink-0 text-amber-600">
                  <AtSign aria-hidden="true" size={18} />
                </span>
                <p>{fallbackMessage}</p>
              </div>
            )}

            {errorMessage && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {errorMessage}
              </p>
            )}

            <div className="space-y-4 pt-1">
              <fieldset>
                <legend className="mb-2.5 text-sm font-semibold text-slate-800">
                  Audience size
                </legend>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Audience size"
                >
                  {audienceTiers.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setAudienceTier(tier)}
                      aria-pressed={audienceTier === tier}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                        audienceTier === tier
                          ? "border-violet-600 bg-violet-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:text-violet-700"
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2.5 text-sm font-semibold text-slate-800">
                  Storefront language
                </legend>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Storefront language"
                >
                  {creatorLanguages.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setLanguage(option)}
                      aria-pressed={language === option}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                        language === option
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>

            <button
              type="submit"
              disabled={!canGenerate}
              className="group flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-violet-600 px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
            >
              {isGenerating ? (
                <>
                  <LoaderCircle
                    aria-hidden="true"
                    className="animate-spin"
                    size={19}
                  />
                  Creating your storefront
                </>
              ) : (
                <>
                  Generate My Storefront
                  <ArrowRight
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-1"
                    size={19}
                  />
                </>
              )}
            </button>

            {isGenerating ? (
              <div
                aria-live="polite"
                className="space-y-2 rounded-2xl bg-violet-50 p-4"
              >
                {generationSteps.map((step, index) => (
                  <p
                    key={step}
                    className={`flex items-center gap-2 text-sm transition ${
                      index <= activeStep
                        ? "font-medium text-violet-800"
                        : "text-violet-300"
                    }`}
                  >
                    {index < activeStep ? (
                      <Check aria-hidden="true" size={16} />
                    ) : index === activeStep ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="animate-spin"
                        size={16}
                      />
                    ) : (
                      <span className="ml-1 mr-1 h-2 w-2 rounded-full bg-violet-200" />
                    )}
                    {step}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-center text-xs text-slate-400">
                No design skills needed. Your first draft is ready in about a
                minute.
              </p>
            )}
          </form>
        </section>

        <p className="mt-6 text-center text-xs text-white/60">
          Built for creators who have something worth sharing.
        </p>
      </div>
    </main>
  );
}
