"use client";

import { ArrowLeft, ChevronDown, Sparkles } from "lucide-react";
import { useState } from "react";
import type { StorefrontData, ProductItem } from "@/lib/schema";

type StorefrontStudioProps = {
  data: StorefrontData;
  onStartOver: () => void;
};

function ProductCard({ product }: { product: ProductItem }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-4">
        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
          {product.format}
        </span>
        <span className="text-lg font-bold text-slate-950">
          ₹{product.price_inr.toLocaleString("en-IN")}
        </span>
      </div>
      <h3 className="text-lg font-semibold leading-snug text-slate-950">
        {product.title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {product.description}
      </p>
      <ul className="mt-4 space-y-2">
        {product.whats_included.map((item, index) => (
          <li
            key={`${product.id}-included-${index}`}
            className="flex gap-2 text-sm leading-5 text-slate-600"
          >
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-500" />
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function StorefrontStudio({
  data,
  onStartOver,
}: StorefrontStudioProps) {
  const [showBonus, setShowBonus] = useState(false);
  const { creator_profile: creator } = data;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white">
              <Sparkles aria-hidden="true" size={18} />
            </span>
            <span className="text-sm font-bold tracking-[0.12em] text-slate-900">
              SUPERPROFILE
            </span>
            <span className="hidden rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:inline-flex">
              Draft created
            </span>
          </div>
          <button
            type="button"
            onClick={onStartOver}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400 hover:text-slate-950"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            <span className="hidden sm:inline">Start over</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="overflow-hidden rounded-[2rem] bg-slate-950 p-6 text-white shadow-xl sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-200">
            <Sparkles aria-hidden="true" size={13} />
            YOUR AI-GENERATED STOREFRONT DRAFT
          </span>
          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-violet-500 text-2xl font-bold">
              {creator.display_name.trim().charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-medium text-violet-200">
                {creator.niche}
                {creator.handle ? ` · @${creator.handle}` : ""}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
                {creator.display_name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                {creator.bio}
              </p>
            </div>
          </div>
        </section>

        <div className="mb-5 mt-10 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-violet-700">
              A focused first lineup
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Your primary products
            </h2>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-500 shadow-sm">
            {data.primary_products.length} ideas
          </span>
        </div>

        <section className="grid gap-4 md:grid-cols-2">
          {data.primary_products.map((product, index) => (
            <ProductCard key={`${product.id}-${index}`} product={product} />
          ))}
        </section>

        <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <button
            type="button"
            onClick={() => setShowBonus((visible) => !visible)}
            aria-expanded={showBonus}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50 sm:px-6"
          >
            <span>
              <span className="block font-semibold text-slate-900">
                More product ideas
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                {data.bonus_products.length} additional ideas to explore
              </span>
            </span>
            <ChevronDown
              aria-hidden="true"
              className={`shrink-0 text-slate-500 transition-transform ${
                showBonus ? "rotate-180" : ""
              }`}
              size={20}
            />
          </button>
          {showBonus && (
            <div className="grid gap-4 border-t border-slate-100 bg-slate-50 p-4 sm:grid-cols-2 sm:p-5">
              {data.bonus_products.map((product, index) => (
                <ProductCard key={`${product.id}-${index}`} product={product} />
              ))}
            </div>
          )}
        </section>

        <p className="mt-6 text-center text-sm text-slate-500">
          Your draft is saved for this session. Editing, preview, and publishing
          are the next steps.
        </p>
      </div>
    </main>
  );
}
