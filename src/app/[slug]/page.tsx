import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { Check, Sparkles } from "lucide-react";
import ProductComparison from "@/components/ProductComparison";
import { storefrontDataSchema } from "@/lib/schema";
import { createDefaultComparisonItems } from "@/lib/product-comparison";
import { supabase } from "@/lib/supabase";

function formatPrice(price: number): string {
  return `₹${price.toLocaleString("en-IN")}`;
}

export default async function PublishedStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-6 text-center text-slate-500">
          Loading storefront...
        </main>
      }
    >
      <PublishedStorefront params={params} />
    </Suspense>
  );
}

async function PublishedStorefront({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  const { data, error } = await supabase
    .from("storefronts")
    .select("content")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Could not load published storefront:", error.code);
    throw new Error("We couldn't load this storefront.");
  }
  if (!data) notFound();

  const parsed = storefrontDataSchema.safeParse(data.content);
  if (!parsed.success) {
    console.error("Published storefront has invalid content:", parsed.error.issues);
    throw new Error("This storefront has invalid saved content.");
  }

  const storefront = parsed.data;
  const creator = storefront.creator_profile;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-600 text-white">
            <Sparkles aria-hidden="true" size={22} />
          </span>
          <p className="mt-5 text-sm font-semibold text-violet-700">
            {creator.niche}
            {creator.handle
              ? ` · ${creator.handle.startsWith("@") ? creator.handle : `@${creator.handle}`}`
              : ""}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            {creator.display_name}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-600">
            {creator.bio}
          </p>
        </header>

        <section>
          <div className="mb-5 text-center">
            <p className="text-sm font-medium text-violet-700">
              Made for this community
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-950">
              Explore the products
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {storefront.primary_products.map((product) => (
              <article
                key={product.id}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex items-center justify-between gap-3 px-5 pt-5">
                  <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                    {product.format}
                  </span>
                  <span className="text-lg font-bold text-slate-950">
                    {formatPrice(product.price_inr)}
                  </span>
                </div>
                <details className="group flex flex-1 flex-col">
                  <summary className="cursor-pointer list-none px-5 pb-5 pt-4">
                    <span className="block text-lg font-semibold leading-snug text-slate-950">
                      {product.title}
                    </span>
                    <span className="mt-2 block text-sm leading-6 text-slate-600">
                      {product.description}
                    </span>
                    <span className="mt-3 block text-sm font-semibold text-violet-700 group-open:hidden">
                      See what&apos;s included
                    </span>
                    <span className="mt-3 hidden text-sm font-semibold text-violet-700 group-open:block">
                      Hide product details
                    </span>
                  </summary>
                  <div className="flex flex-1 flex-col border-t border-slate-100 px-5 pb-5 pt-4">
                    <h3 className="text-sm font-semibold text-slate-900">
                      What you&apos;ll get
                    </h3>
                    <ul className="mt-3 space-y-2">
                      {product.whats_included.map((item, index) => (
                        <li
                          key={`${product.id}-included-${index}`}
                          className="flex gap-2 text-sm leading-5 text-slate-600"
                        >
                          <Check
                            aria-hidden="true"
                            className="mt-0.5 shrink-0 text-emerald-600"
                            size={16}
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto pt-5">
                      <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700">
                        {product.cta_label} — {formatPrice(product.price_inr)}
                      </p>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      Checkout is not connected yet. Contact the creator to
                      purchase this offer.
                    </p>
                  </div>
                </details>
              </article>
            ))}
          </div>
        </section>
        <ProductComparison
          products={storefront.primary_products}
          items={
            storefront.comparison_items ??
            createDefaultComparisonItems(storefront.primary_products)
          }
          editable={false}
        />
      </div>
    </main>
  );
}
