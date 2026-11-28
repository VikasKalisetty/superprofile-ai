"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ExternalLink, LogOut, Plus, Sparkles } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { storefrontDataSchema, type StorefrontData } from "@/lib/schema";
import { supabase } from "@/lib/supabase";

const storefrontRowSchema = z.object({
  slug: z.string().min(1),
  created_at: z.string().nullable().optional(),
  content: storefrontDataSchema,
});

type StorefrontRow = {
  slug: string;
  created_at?: string | null;
  content: StorefrontData;
};

export default function CreatorDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [storefronts, setStorefronts] = useState<StorefrontRow[]>([]);
  const [hasDraft, setHasDraft] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) router.replace("/");
      else setUser(session.user);
    });

    async function loadDashboard() {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (!active) return;
      if (sessionError) {
        setErrorMessage("We couldn't check your account. Please sign in again.");
        setIsLoading(false);
        return;
      }

      const session = sessionData.session;
      if (!session) {
        router.replace("/");
        return;
      }

      setUser(session.user);
      try {
        setHasDraft(
          sessionStorage.getItem("superprofile-storefront-draft") !== null,
        );
      } catch {
        setHasDraft(false);
        setErrorMessage("We couldn't check for a local draft in this browser.");
      }

      const { data, error } = await supabase
        .from("storefronts")
        .select("slug, created_at, content")
        .eq("owner_id", session.user.id)
        .order("created_at", { ascending: false });

      if (!active) return;
      if (error) {
        console.error("Could not load creator storefronts:", error.code);
        setErrorMessage(
          "We couldn't load your storefronts. Check the Supabase storefront table setup and try again.",
        );
      } else {
        const parsedRows = z.array(storefrontRowSchema).safeParse(data);
        if (!parsedRows.success) {
          console.error("Supabase returned invalid storefront records.");
          setErrorMessage(
            "Some saved storefront data is invalid. Please contact support.",
          );
        } else {
          setStorefronts(parsedRows.data);
        }
      }
      setIsLoading(false);
    }

    void loadDashboard();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function handleSignOut() {
    setErrorMessage("");
    const { error } = await supabase.auth.signOut();
    if (error) {
      setErrorMessage("We couldn't sign you out. Please try again.");
      return;
    }
    router.replace("/");
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
              <Sparkles aria-hidden="true" size={18} />
            </span>
            <span className="text-sm font-bold tracking-[0.12em] text-slate-900">
              SUPERPROFILE
            </span>
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <LogOut aria-hidden="true" size={16} />
            Sign out
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-violet-700">
              CREATOR PORTAL
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">
              Your storefronts
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {user?.email ? `Signed in as ${user.email}` : "Manage your published storefronts."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasDraft && (
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
              >
                Continue your draft
                <ArrowRight aria-hidden="true" size={16} />
              </Link>
            )}
            {!hasDraft && (
              <Link
                href="/"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                <Plus aria-hidden="true" size={17} />
                Create storefront
              </Link>
            )}
          </div>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {errorMessage}
          </p>
        )}

        {isLoading ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
            Loading your storefronts...
          </div>
        ) : storefronts.length ? (
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {storefronts.map((storefront) => (
              <article
                key={storefront.slug}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-medium text-violet-700">
                  {storefront.content.creator_profile.niche}
                </p>
                <h2 className="mt-1 text-xl font-semibold text-slate-950">
                  {storefront.content.creator_profile.display_name}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {storefront.content.primary_products.length} products
                  {storefront.created_at
                    ? ` · Published ${new Date(storefront.created_at).toLocaleDateString()}`
                    : ""}
                </p>
                <Link
                  href={`/${storefront.slug}`}
                  className="mt-5 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-700"
                >
                  View storefront
                  <ExternalLink aria-hidden="true" size={15} />
                </Link>
              </article>
            ))}
          </section>
        ) : (
          !errorMessage && (
            <section className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
                <Sparkles aria-hidden="true" size={22} />
              </span>
              <h2 className="mt-4 text-xl font-semibold text-slate-950">
                Your first storefront is one idea away
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Create a draft for free, then publish it here when it is ready.
              </p>
            </section>
          )
        )}
      </div>
    </main>
  );
}
