"use client";

import {
  ArrowRight,
  AtSign,
  Check,
  LoaderCircle,
  LogIn,
  LogOut,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import AuthDialog, {
  type AuthDialogMode,
} from "@/components/AuthDialog";
import SuperProfileLogo from "@/components/SuperProfileLogo";
import StorefrontStudio from "@/components/StorefrontStudio";
import { creatorLanguages, storefrontDataSchema } from "@/lib/schema";
import type { StorefrontData } from "@/lib/schema";
import { supabase } from "@/lib/supabase";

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
  const router = useRouter();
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
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<AuthDialogMode | null>(null);
  const [accountError, setAccountError] = useState("");
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setAuthUser(session?.user ?? null);
      setAuthLoading(false);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setAccountError("We couldn't check your account status.");
      else setAuthUser(data.session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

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

  function handleAuthenticated() {
    // Show sign-in required popup - storefront will be saved temporarily but
    // changes won't be tracked until user signs in
    setAuthMode("sign_in_required");
  }

  async function handleSignOut() {
    setAccountError("");
    const { error } = await supabase.auth.signOut();
    if (error) {
      setAccountError("We couldn't sign you out. Please try again.");
      return;
    }
    setAuthUser(null);
  }

  if (storefront) {
    // Show shareable link popup after storefront generation
    // The link is available immediately, but changes are only tracked after sign-in
    setAuthMode("sign_in_required");
    return (
      <>
        <StorefrontStudio data={storefront} onStartOver={startOver} />
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm"
          id="share-link-popup"
        >
          <div
            className="bg-white rounded-xl p-8 max-w-sm w-full mx-4 sm:p-10 text-center"
            role="alert"
            aria-live="polite"
          >
            <h3 className="mb-4 text-xl font-semibold text-slate-900">
              Storefront Generated! 🎉
            </h3>
            <p className="mb-6 text-slate-600">
              Your storefront is ready. Share this link with your audience:
            </p>
            <div className="mb-6">
              <input
                type="text"
                id="share-link-input"
                value={typeof window !== "undefined" ? window.location.origin + "/s/storefront" : ""}
                readOnly
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
              />
              <button
                id="copy-link-btn"
                className="mt-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition"
              >
                Copy Link
              </button>
            </div>
            <p className="text-sm text-slate-500">
              Changes won't be saved until you{" "}
              <span className="text-blue-600 font-medium" onClick={() => setAuthMode("sign_in")}>
                sign in
              </span>
              to keep track of them.
            </p>
            <button
              onClick={() => setAuthMode("sign_in")}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition"
            >
              Sign in to Track Changes
            </button>
            <button
              onClick={() => setAuthMode(null)}
              className="mt-2 rounded-xl bg-slate-100 px-4 py-2 text-sm text-slate-700 hover:bg-slate-200 transition"
            >
              Close
            </button>
          </div>
        </div>
      </>
    );
  }

  const canGenerate =
    (instagramInput.trim().length > 0 || description.trim().length > 0) &&
    !isGenerating;

  return (
    <>
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-blue-950 px-4 py-8 sm:px-6 sm:py-12 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(460px,0.95fr)] lg:items-stretch lg:bg-white lg:p-0">
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2 sm:right-6 sm:top-6">
        {authLoading ? (
          <span className="rounded-full bg-white/90 px-3 py-2 text-xs font-medium text-slate-600 shadow-sm">
            Checking account...
          </span>
        ) : authUser ? (
          <>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-blue-50 hover:text-blue-800"
            >
              <UserRound aria-hidden="true" size={15} />
              <span className="hidden sm:inline">My portal</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label="Sign out"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-blue-50 hover:text-blue-800"
            >
              <LogOut aria-hidden="true" size={15} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setAuthMode("sign_in")}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-blue-50 hover:text-blue-800"
            >
              <LogIn aria-hidden="true" size={15} />
              Log in
            </button>
          </>
        )}
      </div>
      {accountError && (
        <p
          role="alert"
          className="absolute right-4 top-16 z-20 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 shadow-sm sm:right-6"
        >
          {accountError}
        </p>
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-1 opacity-90 lg:hidden"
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
        className="absolute inset-0 bg-blue-950/75 backdrop-blur-sm lg:hidden"
      />

      <aside className="relative hidden min-h-screen flex-col justify-center overflow-hidden bg-blue-50 px-8 py-12 lg:flex lg:py-5 xl:px-14">
        <div className="relative z-10 mx-auto w-full max-w-2xl">
          <div className="mb-8 lg:mb-5">
            <SuperProfileLogo
              size={48}
              wordmarkClassName="text-2xl text-slate-950"
            />
          </div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700 lg:text-xs">
            Built for the next generation of creators
          </p>
          <h2 className="mt-4 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-slate-950 lg:mt-3 lg:text-3xl xl:text-4xl">
            You already have the knowledge. Let&apos;s make it sell.
          </h2>
          <p className="mt-4 max-w-lg text-base leading-7 text-slate-600 lg:mt-2 lg:text-sm lg:leading-6">
            Turn what you teach, make, and share into simple offers your
            community can actually buy.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 lg:mt-5 lg:gap-2">
            {[
              {
                photo: "photo-1534438327276-14e5300c3a48",
                label: "Fitness creators",
                className: "h-48 lg:h-36",
              },
              {
                photo: "photo-1556911220-bff31c812dba",
                label: "Food & cooking",
                className: "mt-8 h-48 lg:mt-4 lg:h-36",
              },
              {
                photo: "photo-1558655146-d09347e92766",
                label: "Design & creativity",
                className: "-mt-8 h-48 lg:-mt-4 lg:h-36",
              },
              {
                photo: "photo-1521737711867-e3b97375f902",
                label: "Coaches & educators",
                className: "h-48 lg:h-36",
              },
            ].map((creator) => (
              <div
                key={creator.label}
                className={`relative overflow-hidden rounded-3xl bg-cover bg-center shadow-lg ${creator.className}`}
                style={{
                  backgroundImage: `url(https://images.unsplash.com/${creator.photo}?auto=format&fit=crop&w=900&q=85)`,
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-blue-950/65 via-transparent to-transparent" />
                <span className="absolute bottom-4 left-4 rounded-full border border-white/40 bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-800 backdrop-blur">
                  {creator.label}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-2 text-sm text-slate-600 lg:mt-4 lg:text-xs">
            <span className="rounded-full bg-white px-3 py-2 shadow-sm">
              Ebooks
            </span>
            <span className="rounded-full bg-white px-3 py-2 shadow-sm">
              Courses
            </span>
            <span className="rounded-full bg-white px-3 py-2 shadow-sm">
              1:1 sessions
            </span>
            <span className="rounded-full bg-white px-3 py-2 shadow-sm">
              Communities
            </span>
          </div>
        </div>
      </aside>

      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center lg:max-w-none lg:justify-center lg:px-5 lg:py-3 xl:px-8">
        <SuperProfileLogo
          size={40}
          className="mb-6 sm:mb-8 lg:hidden"
          wordmarkClassName="text-lg text-white"
        />

        <section className="w-full rounded-[2rem] bg-white p-5 shadow-[0_30px_100px_rgba(0,0,0,0.35)] sm:p-9 lg:max-w-xl lg:border lg:border-slate-100 lg:p-5 lg:shadow-[0_20px_70px_rgba(15,23,42,0.1)]">
          <div className="mb-7 text-center lg:mb-3">
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 lg:mb-1">
              <Sparkles aria-hidden="true" size={13} />
              YOUR CREATOR BUSINESS, STARTS HERE
            </span>
            <h1 className="mx-auto max-w-lg text-3xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-3xl">
              Turn your audience into a storefront in 60 seconds.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500 sm:text-base lg:mt-1 lg:text-sm lg:leading-5">
              Tell us what you create. We&apos;ll shape it into products your
              audience will love.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 lg:space-y-3">
            <div>
              <label
                htmlFor="instagram-handle"
                className="mb-2 block text-sm font-semibold text-slate-800 lg:mb-1"
              >
                Your Instagram profile
                <span className="ml-1 font-normal text-slate-400">
                  (optional)
                </span>
              </label>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-blue-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-100">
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
                  className="h-13 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 lg:h-10"
                  aria-describedby="instagram-hint"
                />
              </div>
              <p id="instagram-hint" className="mt-1.5 text-xs text-slate-400 lg:mt-1">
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
                className="mb-2 block text-sm font-semibold text-slate-800 lg:mb-1"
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
                className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 lg:h-24 lg:resize-none lg:py-2"
                aria-describedby="description-hint"
              />
              <p
                id="description-hint"
                className="mt-1.5 flex justify-between text-xs text-slate-400 lg:mt-1"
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

            <div className="space-y-4 pt-1 lg:grid lg:grid-cols-2 lg:gap-3 lg:space-y-0 lg:pt-0">
              <fieldset>
                <legend className="mb-2.5 text-sm font-semibold text-slate-800 lg:mb-2">
                  Audience size
                </legend>
                <div
                  className="flex flex-wrap gap-2 lg:gap-1.5"
                  role="group"
                  aria-label="Audience size"
                >
                  {audienceTiers.map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setAudienceTier(tier)}
                      aria-pressed={audienceTier === tier}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition lg:px-3 lg:py-1.5 lg:text-xs ${
                        audienceTier === tier
                          ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700"
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2.5 text-sm font-semibold text-slate-800 lg:mb-2">
                  Storefront language
                </legend>
                <div
                  className="flex flex-wrap gap-2 lg:gap-1.5"
                  role="group"
                  aria-label="Storefront language"
                >
                  {creatorLanguages.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setLanguage(option)}
                      aria-pressed={language === option}
                      className={`rounded-full border px-4 py-2 text-sm font-medium transition lg:px-3 lg:py-1.5 lg:text-xs ${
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
              className="group flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none lg:min-h-11 lg:py-2 lg:text-sm"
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
                className="space-y-2 rounded-2xl bg-blue-50 p-4"
              >
                {generationSteps.map((step, index) => (
                  <p
                    key={step}
                    className={`flex items-center gap-2 text-sm transition ${
                      index <= activeStep
                        ? "font-medium text-blue-800"
                        : "text-blue-300"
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
                      <span className="ml-1 mr-1 h-2 w-2 rounded-full bg-blue-200" />
                    )}
                    {step}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-center text-xs text-slate-400 lg:hidden">
                No design skills needed. Your first draft is ready in about a
                minute.
              </p>
            )}
          </form>
        </section>

        <p className="mt-6 text-center text-xs text-white/60 lg:hidden">
          Built for creators who have something worth sharing.
        </p>
      </div>
      </main>
      {authMode && (
        <AuthDialog
          key={authMode}
          open
          initialMode={authMode}
          redirectTo="/dashboard"
          onClose={() => setAuthMode(null)}
          onAuthenticated={handleAuthenticated}
        />
      )}
      </>
  );
}
