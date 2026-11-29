"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import SuperProfileLogo from "@/components/SuperProfileLogo";
import { supabase } from "@/lib/supabase";

export type AuthDialogMode = "sign_in" | "sign_up" | "sign_in_required";

type AuthDialogProps = {
  open: boolean;
  initialMode: AuthDialogMode;
  redirectTo: string;
  onClose: () => void;
  onAuthenticated: (session: Session) => void;
  onOAuthFailure?: () => void;
};

export default function AuthDialog({
  open,
  initialMode,
  redirectTo,
  onClose,
  onAuthenticated,
  onOAuthFailure,
}: AuthDialogProps) {
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");
    setIsSubmitting(true);
    const authRedirectUrl = new URL(redirectTo, window.location.origin).toString();

    try {
      if (mode === "sign_in") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (!data.session) {
          throw new Error("We couldn't start your session. Please try again.");
        }
        onAuthenticated(data.session);
        return;
      }

      if (mode === "sign_in_required") {
        // User is signing in to track changes; just authenticate and close
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (!data.session) {
          throw new Error("We couldn't start your session. Please try again.");
        }
        onAuthenticated(data.session);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: authRedirectUrl,
        },
      });
      if (error) throw error;
      if (data.session) {
        onAuthenticated(data.session);
      } else {
        setNotice("Check your email to confirm your account, then continue.");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We couldn't complete that account request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleOAuth(provider: "google" | "azure") {
    setErrorMessage("");
    setNotice("");
    setIsSubmitting(true);
    const authRedirectUrl = new URL(redirectTo, window.location.origin).toString();

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: authRedirectUrl,
          ...(provider === "azure" ? { scopes: "email" } : {}),
        },
      });
      if (error) throw error;
    } catch (error) {
      onOAuthFailure?.();
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We couldn't start secure sign-in. Please try again.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        className="max-h-[94vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-7"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <SuperProfileLogo
                size={24}
                wordmarkClassName="text-sm text-slate-950"
              />
              <span className="text-sm font-medium text-slate-500">Account</span>
            </div>
            <h2
              id="auth-dialog-title"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-950"
            >
              {mode === "sign_in"
                ? "Welcome back"
                : mode === "sign_up"
                  ? "Create your account"
                  : "Sign in to keep changes"}
            </h2>
            <p className="mt-1 text-sm leading-5 text-slate-500">
              {mode === "sign_in"
                ? "Sign in to manage your creator storefronts."
                : mode === "sign_up"
                  ? "Your draft stays here while you set up your account."
                  : "Sign in to keep track of changes to your storefront."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleOAuth("google")}
            className="min-h-11 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Continue with Google
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleOAuth("azure")}
            className="min-h-11 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            Continue with Microsoft
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-slate-400">
          Social sign-in must be enabled in Supabase Authentication settings.
        </p>

        <div className="my-5 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          or use email
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "sign_up" && (
            <label className="block text-sm font-medium text-slate-700">
              Full name
              <input
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="Any name or nickname"
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                required
              />
              <span className="mt-1 block text-xs font-normal text-slate-400">
                Any display name is okay; no real-name format is checked.
              </span>
            </label>
          )}
          <label className="block text-sm font-medium text-slate-700">
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              required
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input
              type="password"
              autoComplete={
                mode === "sign_in" ? "current-password" : "new-password"
              }
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
              required
            />
            {mode === "sign_up" && (
              <span className="mt-1 block text-xs font-normal text-slate-400">
                Use at least 8 characters.
              </span>
            )}
          </label>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700"
            >
              {errorMessage}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
            >
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="min-h-12 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
          >
            {isSubmitting
              ? "Please wait..."
              : mode === "sign_in"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          {mode === "sign_in" ? "New to SuperProfile?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() =>
              setMode((current) =>
                current === "sign_in" ? "sign_up" : "sign_in",
              )
            }
            className="font-semibold text-blue-700 hover:text-blue-900"
          >
            {mode === "sign_in" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </section>
    </div>
  );
}
