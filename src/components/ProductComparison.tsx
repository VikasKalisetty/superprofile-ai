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
      className="mt-10 rounded-3xl border border-blue-100 bg-white p-3 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-blue-700">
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
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 sm:min-h-10 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
          >
            <Plus aria-hidden="true" size={16} />
            Add comparison
          </button>
        )}
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 md:mt-5 md:overflow-x-auto">
        <table className="w-full table-fixed border-collapse text-left md:min-w-[620px] md:table-auto">
          <thead className="bg-blue-50/70">
            <tr>
              <th
                scope="col"
                className="w-[25%] bg-blue-50 px-1.5 py-2 text-[10px] font-semibold uppercase leading-tight tracking-wide text-slate-600 sm:px-4 sm:py-3 sm:text-xs md:sticky md:left-0 md:z-10 md:min-w-56"
              >
                Feature
              </th>
              {products.map((product) => (
                <th
                  key={product.id}
                  scope="col"
                  className="px-1 py-2 text-[10px] font-semibold leading-tight text-slate-800 sm:px-4 sm:py-3 sm:text-sm md:min-w-36"
                >
                  <span className="block break-words [overflow-wrap:anywhere]">
                    {product.title}
                  </span>
                  <span className="mt-1 block text-[9px] font-medium text-blue-700 sm:text-xs">
                    ₹{product.price_inr.toLocaleString("en-IN")}
                  </span>
                </th>
              ))}
              {editable && (
                <th
                  scope="col"
                  className="w-7 px-0.5 py-2 sm:w-12 sm:px-2 sm:py-3"
                />
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item, index) => (
              <tr key={item.id} className="hover:bg-blue-50/30">
                <th
                  scope="row"
                  className="bg-white px-1.5 py-2 text-[10px] font-medium leading-tight text-slate-700 sm:px-4 sm:py-3 sm:text-sm md:sticky md:left-0 md:z-[1]"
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
                      className="min-h-7 min-w-0 w-full rounded-md border border-slate-200 bg-white px-1 py-1 text-[10px] leading-tight outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 sm:min-h-9 sm:rounded-lg sm:px-2.5 sm:text-sm"
                    />
                  ) : (
                    item.label
                  )}
                </th>
                {products.map((product) => {
                  const included = item.product_ids.includes(product.id);
                  return (
                    <td
                      key={product.id}
                      className="px-1 py-2 text-center sm:px-4 sm:py-3"
                    >
                      {editable ? (
                        <input
                          type="checkbox"
                          aria-label={`${item.label} included in ${product.title}`}
                          checked={included}
                          onChange={(event) =>
                            toggleProduct(item, product.id, event.target.checked)
                          }
                          className="h-3.5 w-3.5 accent-blue-600 sm:h-4 sm:w-4"
                        />
                      ) : included ? (
                        <Check
                          aria-label={`Included in ${product.title}`}
                          className="mx-auto text-blue-700"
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
                  <td className="px-0.5 py-2 text-center sm:px-2 sm:py-3">
                    <button
                      type="button"
                      onClick={() =>
                        onChange?.(items.filter((entry) => entry.id !== item.id))
                      }
                      aria-label={`Remove ${item.label} comparison`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-700 sm:h-8 sm:w-8"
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
