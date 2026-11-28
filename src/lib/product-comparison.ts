import type { ProductComparisonItem, ProductItem } from "@/lib/schema";

function normalizeLabel(label: string): string {
  return label.trim().replace(/\s+/g, " ").toLowerCase();
}

export function createDefaultComparisonItems(
  products: ProductItem[],
): ProductComparisonItem[] {
  const rows = new Map<string, { label: string; productIds: Set<string> }>();

  for (const product of products) {
    for (const includedItem of product.whats_included) {
      const label = includedItem.trim().replace(/\s+/g, " ");
      const key = normalizeLabel(label);
      const row = rows.get(key) ?? { label, productIds: new Set<string>() };
      row.productIds.add(product.id);
      rows.set(key, row);
    }
  }

  return Array.from(rows.values(), (row, index) => ({
    id: `comparison-${index + 1}`,
    label: row.label,
    product_ids: Array.from(row.productIds),
  }));
}

export function includeProductInComparisonItems(
  items: ProductComparisonItem[],
  product: ProductItem,
): ProductComparisonItem[] {
  const updatedItems = [...items];

  product.whats_included.forEach((includedItem, index) => {
    const key = normalizeLabel(includedItem);
    const existingIndex = updatedItems.findIndex(
      (item) => normalizeLabel(item.label) === key,
    );

    if (existingIndex >= 0) {
      const existing = updatedItems[existingIndex];
      if (!existing.product_ids.includes(product.id)) {
        updatedItems[existingIndex] = {
          ...existing,
          product_ids: [...existing.product_ids, product.id],
        };
      }
      return;
    }

    updatedItems.push({
      id: `product-${product.id}-included-${index + 1}`,
      label: includedItem.trim().replace(/\s+/g, " "),
      product_ids: [product.id],
    });
  });

  return updatedItems;
}

export function removeProductFromComparisonItems(
  items: ProductComparisonItem[],
  productId: string,
): ProductComparisonItem[] {
  return items.flatMap((item) => {
    const productIds = item.product_ids.filter((id) => id !== productId);
    if (item.product_ids.length > 0 && productIds.length === 0) return [];
    return [{ ...item, product_ids: productIds }];
  });
}
