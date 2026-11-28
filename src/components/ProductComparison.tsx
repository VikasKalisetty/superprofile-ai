"use client";

import { Check, Plus, X } from "lucide-react";
import type { ProductComparisonItem, ProductItem } from "@/lib/schema";

type ProductComparisonProps = {
  products: ProductItem[];
  items: ProductComparisonItem[];
  editable: boolean;
  onChange?: (items: ProductComparisonItem[]) => void;
};

export default function ProductComparison({
  products,
  items,
  editable,
  onChange,
}: ProductComparisonProps) {
  if (!editable && items.length === 0) return null;

  function updateItem(id: string, update: Partial<ProductComparisonItem>) {
    onChange?.(
      items.map((item) => (item.id === id ? { ...item, ...update } : item)),
    );
  }

  function addItem() {
    onChange?.([
      ...items,
      {
        id: crypto.randomUUID(),
        label: "New comparison",
        product_ids: [],
      },
    ]);
  }

  function toggleProduct(
    item: ProductComparisonItem,
    productId: string,
    included: boolean,
  ) {
    const productIds = included
      ? [...item.product_ids, productId]
      : item.product_ids.filter((id) => id !== productId);
    updateItem(item.id, { product_ids: productIds });
  }

  return (
    <section
      aria-labelledby="product-comparison-title"
      className="mt-10 rounded-3xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-violet-700">
            Compare your offers
          </p>
          <h2
            id="product-comparison-title"
            className="mt-1 text-2xl font-semibold tracking-tight text-slate-950"
          >
            What&apos;s included
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {editable
              ? "Started from your product details. Edit the comparisons and tick what each offer includes."
              : "Compare what each offer includes before you choose."}
          </p>
        </div>
        {editable && (
          <button
            type="button"
            onClick={addItem}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100"
          >
            <Plus aria-hidden="true" size={16} />
            Add comparison
          </button>
        )}
      </div>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full min-w-[620px] border-collapse text-left">
          <thead className="bg-violet-50/70">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-10 min-w-56 bg-violet-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Feature
              </th>
              {products.map((product) => (
                <th
                  key={product.id}
                  scope="col"
                  className="min-w-36 px-4 py-3 text-sm font-semibold text-slate-800"
                >
                  <span className="block">{product.title}</span>
                  <span className="mt-1 block text-xs font-medium text-violet-700">
                    ₹{product.price_inr.toLocaleString("en-IN")}
                  </span>
                </th>
              ))}
              {editable && <th scope="col" className="w-12 px-2 py-3" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item, index) => (
              <tr key={item.id} className="hover:bg-violet-50/30">
                <th
                  scope="row"
                  className="sticky left-0 z-[1] bg-white px-4 py-3 text-sm font-medium text-slate-700"
                >
                  {editable ? (
                    <input
                      type="text"
                      aria-label={`Comparison feature ${index + 1}`}
                      value={item.label}
                      onChange={(event) =>
                        updateItem(item.id, { label: event.target.value })
                      }
                      onBlur={() => {
                        if (!item.label.trim()) {
                          updateItem(item.id, { label: "New comparison" });
                        }
                      }}
                      className="min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                    />
                  ) : (
                    item.label
                  )}
                </th>
                {products.map((product) => {
                  const included = item.product_ids.includes(product.id);
                  return (
                    <td key={product.id} className="px-4 py-3 text-center">
                      {editable ? (
                        <input
                          type="checkbox"
                          aria-label={`${item.label} included in ${product.title}`}
                          checked={included}
                          onChange={(event) =>
                            toggleProduct(item, product.id, event.target.checked)
                          }
                          className="h-4 w-4 accent-violet-600"
                        />
                      ) : included ? (
                        <Check
                          aria-label={`Included in ${product.title}`}
                          className="mx-auto text-violet-700"
                          size={18}
                        />
                      ) : (
                        <span
                          aria-label={`Not included in ${product.title}`}
                          className="text-slate-300"
                        >
                          —
                        </span>
                      )}
                    </td>
                  );
                })}
                {editable && (
                  <td className="px-2 py-3 text-center">
                    <button
                      type="button"
                      onClick={() =>
                        onChange?.(items.filter((entry) => entry.id !== item.id))
                      }
                      aria-label={`Remove ${item.label} comparison`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-700"
                    >
                      <X aria-hidden="true" size={16} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
