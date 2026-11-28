"use client";

import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  Eye,
  ExternalLink,
  Globe,
  GripVertical,
  LoaderCircle,
  LogOut,
  Pencil,
  ShoppingBag,
  Sparkles,
  Plus,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
} from "react";
import type { Session } from "@supabase/supabase-js";
import AuthDialog, {
  type AuthDialogMode,
} from "@/components/AuthDialog";
import ProductComparison from "@/components/ProductComparison";
import {
  creatorLanguages,
  creatorProfileSchema,
  productFormats,
  productItemSchema,
  type CreatorProfile,
  type ProductComparisonItem,
  type ProductItem,
  type StorefrontData,
} from "@/lib/schema";
import {
  createDefaultComparisonItems,
  includeProductInComparisonItems,
  removeProductFromComparisonItems,
} from "@/lib/product-comparison";
import { supabase } from "@/lib/supabase";

type StorefrontStudioProps = {
  data: StorefrontData;
  onStartOver: () => void;
};

type StudioMode = "edit" | "preview";
type ProductCollection = "primary_products" | "bonus_products";
type ProductLocation = {
  collection: ProductCollection;
  index: number;
};

const draftStorageKey = "superprofile-storefront-draft";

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

function PublishSuccessDialog({
  url,
  onClose,
}: {
  url: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-success-title"
        className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <Globe aria-hidden="true" size={22} />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish confirmation"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600"
          >
            <X aria-hidden="true" size={17} />
          </button>
        </div>
        <h2
          id="publish-success-title"
          className="mt-5 text-2xl font-semibold tracking-tight text-slate-950"
        >
          Your storefront is published
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Share this link with your audience. You can find it again in your
          creator portal.
        </p>
        <p className="mt-4 break-all rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
          {url}
        </p>
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          Open storefront
          <ExternalLink aria-hidden="true" size={16} />
        </a>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 min-h-11 w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          Back to editing
        </button>
      </section>
    </div>
  );
}

function formatPrice(price: number): string {
  return `₹${price.toLocaleString("en-IN")}`;
}

function ProductCard({
  product,
  mode,
  expanded,
  showIncludedByDefault,
  isDropTarget,
  canMoveEarlier,
  canMoveLater,
  canPromote,
  canDemote,
  onOpen,
  onEdit,
  onBuy,
  onMove,
  onPromote,
  onDemote,
  onDragStart,
  onDragEnd,
  onDrop,
}: {
  product: ProductItem;
  mode: StudioMode;
  expanded: boolean;
  showIncludedByDefault: boolean;
  isDropTarget: boolean;
  canMoveEarlier: boolean;
  canMoveLater: boolean;
  canPromote: boolean;
  canDemote: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onBuy: () => void;
  onMove: (direction: -1 | 1) => void;
  onPromote?: () => void;
  onDemote?: () => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onDrop?: () => void;
}) {
  return (
    <article
      draggable={mode === "edit"}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(event) => {
        if (mode === "edit" && onDrop) event.preventDefault();
      }}
      onDrop={(event) => {
        if (mode !== "edit" || !onDrop) return;
        event.preventDefault();
        event.stopPropagation();
        onDrop();
      }}
      className={`flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition ${
        mode === "edit"
          ? `cursor-grab border-slate-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md active:cursor-grabbing ${
              isDropTarget ? "border-violet-500 ring-2 ring-violet-200" : ""
            }`
          : "border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
          {product.format}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-slate-950">
            {formatPrice(product.price_inr)}
          </span>
          {mode === "edit" && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit ${product.title}`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-violet-50 hover:text-violet-700"
            >
              <Pencil aria-hidden="true" size={16} />
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        aria-expanded={mode === "preview" ? expanded : undefined}
        className="block w-full px-5 pb-3 pt-4 text-left"
      >
        <span className="block text-lg font-semibold leading-snug text-slate-950">
          {product.title}
        </span>
        <span className="mt-2 block text-sm leading-6 text-slate-600">
          {product.description}
        </span>
        <span className="mt-3 block text-sm font-semibold text-violet-700">
          {mode === "edit"
            ? "Click to edit product"
            : expanded
              ? "Hide product details"
              : "See what’s included"}
        </span>
      </button>

      {mode === "edit" ? (
        <>
          {showIncludedByDefault && (
            <div className="border-t border-slate-100 px-5 pb-4 pt-3">
              <h4 className="text-sm font-semibold text-slate-900">
                What&apos;s included
              </h4>
              <ul className="mt-3 space-y-2">
                {product.whats_included.map((item, index) => (
                  <li
                    key={`${product.id}-edit-included-${index}`}
                    className="flex gap-2 text-sm leading-5 text-slate-600"
                  >
                    <Check
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-violet-600"
                      size={16}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <details className="mx-5 mb-3 rounded-xl bg-slate-50 px-4 py-3">
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-700">
              Why {formatPrice(product.price_inr)}?
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {product.pricing_rationale}
            </p>
          </details>
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3">
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <GripVertical aria-hidden="true" size={14} />
              Drag to arrange
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onMove(-1)}
                disabled={!canMoveEarlier}
                aria-label={`Move ${product.title} earlier`}
                title="Move earlier"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowUp aria-hidden="true" size={15} />
              </button>
              <button
                type="button"
                onClick={() => onMove(1)}
                disabled={!canMoveLater}
                aria-label={`Move ${product.title} later`}
                title="Move later"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ArrowDown aria-hidden="true" size={15} />
              </button>
              {onPromote && (
                <button
                  type="button"
                  onClick={onPromote}
                  disabled={!canPromote}
                  aria-label={`Add ${product.title} to main products`}
                  title={
                    canPromote
                      ? "Add to main products"
                      : "Main products are limited to six"
                  }
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-violet-50 px-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus aria-hidden="true" size={14} />
                  Add to main
                </button>
              )}
              {onDemote && (
                <button
                  type="button"
                  onClick={onDemote}
                  disabled={!canDemote}
                  aria-label={`Move ${product.title} to product ideas`}
                  title={
                    canDemote
                      ? "Move back to product ideas"
                      : "Keep at least three main products and six product ideas"
                  }
                  className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-slate-100 px-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ArrowDown aria-hidden="true" size={14} />
                  To ideas
                </button>
              )}
            </div>
          </div>
        </>
      ) : (
        expanded && (
          <div className="flex flex-1 flex-col border-t border-slate-100 px-5 pb-5 pt-4">
            <h4 className="text-sm font-semibold text-slate-900">
              What&apos;s included
            </h4>
            <ul className="mt-3 space-y-2">
              {product.whats_included.map((item, index) => (
                <li
                  key={`${product.id}-preview-${index}`}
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
              <button
                type="button"
                onClick={onBuy}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
              >
                <ShoppingBag aria-hidden="true" size={17} />
                {product.cta_label} — {formatPrice(product.price_inr)}
              </button>
            </div>
          </div>
        )
      )}
    </article>
  );
}

function ProductEditor({
  product,
  onClose,
  onSave,
}: {
  product: ProductItem;
  onClose: () => void;
  onSave: (product: ProductItem) => void;
}) {
  const [title, setTitle] = useState(product.title);
  const [format, setFormat] = useState(product.format);
  const [price, setPrice] = useState(String(product.price_inr));
  const [description, setDescription] = useState(product.description);
  const [rationale, setRationale] = useState(product.pricing_rationale);
  const [included, setIncluded] = useState(product.whats_included.join("\n"));
  const [ctaLabel, setCtaLabel] = useState(product.cta_label);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const deliverables = included
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);

    if (!price.trim() || !Number.isFinite(Number(price))) {
      setError("Enter a valid product price.");
      return;
    }

    if (deliverables.length < 3 || deliverables.length > 4) {
      setError("Add 3 or 4 deliverables, one per line.");
      return;
    }

    const updatedProduct = productItemSchema.safeParse({
      ...product,
      title,
      format,
      price_inr: Number(price),
      description,
      pricing_rationale: rationale,
      whats_included: deliverables,
      cta_label: ctaLabel,
    });

    if (!updatedProduct.success) {
      setError("Complete each field before saving your product.");
      return;
    }

    onSave(updatedProduct.data);
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
        className="max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-violet-700">Edit product</p>
            <h2
              id="product-editor-title"
              className="mt-1 text-2xl font-semibold text-slate-950"
            >
              Make it yours
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product editor"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Product title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700">
              Format
              <select
                value={format}
                onChange={(event) => {
                  const selectedFormat = productFormats.find(
                    (item) => item === event.target.value,
                  );
                  if (selectedFormat) setFormat(selectedFormat);
                }}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              >
                {productFormats.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Price (INR)
              <input
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
                required
              />
            </label>
          </div>

          <label className="block text-sm font-medium text-slate-700">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            What&apos;s included (3–4 lines)
            <textarea
              value={included}
              onChange={(event) => setIncluded(event.target.value)}
              rows={4}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Pricing rationale
            <textarea
              value={rationale}
              onChange={(event) => setRationale(event.target.value)}
              rows={2}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Button label
            <input
              value={ctaLabel}
              onChange={(event) => setCtaLabel(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>

          {error && (
            <p role="alert" className="text-sm font-medium text-rose-700">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-11 flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              Save changes
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ProfileEditor({
  profile,
  onClose,
  onSave,
}: {
  profile: CreatorProfile;
  onClose: () => void;
  onSave: (profile: CreatorProfile) => void;
}) {
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [handle, setHandle] = useState(profile.handle ?? "");
  const [niche, setNiche] = useState(profile.niche);
  const [bio, setBio] = useState(profile.bio);
  const [language, setLanguage] = useState(profile.language);
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const updatedProfile = creatorProfileSchema.safeParse({
      display_name: displayName,
      handle: handle.trim() || undefined,
      niche,
      bio,
      language,
    });

    if (!updatedProfile.success) {
      setError("Check your profile details and keep the bio under 220 characters.");
      return;
    }

    onSave(updatedProfile.data);
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-editor-title"
        className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-7"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-violet-700">
              Creator profile
            </p>
            <h2
              id="profile-editor-title"
              className="mt-1 text-2xl font-semibold text-slate-950"
            >
              Edit your introduction
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Display name
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Instagram handle
            <input
              value={handle}
              onChange={(event) => setHandle(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Niche
            <input
              value={niche}
              onChange={(event) => setNiche(event.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Bio <span className="font-normal text-slate-400">({bio.length}/220)</span>
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={220}
              rows={3}
              className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
              required
            />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Storefront language
            <select
              value={language}
              onChange={(event) => {
                const selectedLanguage = creatorLanguages.find(
                  (item) => item === event.target.value,
                );
                if (selectedLanguage) setLanguage(selectedLanguage);
              }}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100"
            >
              {creatorLanguages.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          {error && (
            <p role="alert" className="text-sm font-medium text-rose-700">
              {error}
            </p>
          )}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-11 flex-1 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              Save profile
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function DemoCheckout({
  product,
  onClose,
}: {
  product: ProductItem;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-5">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <ShoppingBag aria-hidden="true" size={22} />
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close demo checkout"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600"
          >
            <X aria-hidden="true" size={17} />
          </button>
        </div>
        <p className="mt-5 text-sm font-semibold text-violet-700">
          DEMO CHECKOUT
        </p>
        <h2
          id="checkout-title"
          className="mt-1 text-2xl font-semibold tracking-tight text-slate-950"
        >
          {product.title}
        </h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          On SuperProfile, your customer completes a secure UPI or card payment
          here.
        </p>
        <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <span className="text-sm font-medium text-slate-600">Total</span>
          <span className="text-lg font-bold text-slate-950">
            {formatPrice(product.price_inr)}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-12 w-full rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Back to storefront preview
        </button>
      </section>
    </div>
  );
}

export default function StorefrontStudio({
  data,
  onStartOver,
}: StorefrontStudioProps) {
  const [storefront, setStorefront] = useState<StorefrontData>(() => ({
    ...data,
    comparison_items:
      data.comparison_items ??
      createDefaultComparisonItems(data.primary_products),
  }));
  const [mode, setMode] = useState<StudioMode>("edit");
  const [showBonus, setShowBonus] = useState(false);
  const [productExpansionOverrides, setProductExpansionOverrides] = useState<
    Record<string, boolean>
  >({});
  const [isSinglePrimaryRow, setIsSinglePrimaryRow] = useState(false);
  const [draggedProduct, setDraggedProduct] =
    useState<ProductLocation | null>(null);
  const [productListMessage, setProductListMessage] = useState("");
  const [editingProduct, setEditingProduct] =
    useState<ProductLocation | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState<ProductItem | null>(
    null,
  );
  const [session, setSession] = useState<Session | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [authMode, setAuthMode] = useState<AuthDialogMode | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [publishedUrl, setPublishedUrl] = useState("");
  const productGridRef = useRef<HTMLElement | null>(null);
  const autoPublishStarted = useRef(false);

  useEffect(() => {
    const grid = productGridRef.current;
    if (!grid) return;

    const measureRows = () => {
      const cards = Array.from(grid.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement,
      );
      const firstTop = cards[0]?.getBoundingClientRect().top;
      setIsSinglePrimaryRow(
        firstTop !== undefined &&
          cards.every(
          (card) => Math.abs(card.getBoundingClientRect().top - firstTop) < 4,
          ),
      );
    };

    measureRows();
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(measureRows);
    observer.observe(grid);
    Array.from(grid.children).forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [storefront.primary_products.length]);

  useEffect(() => {
    try {
      sessionStorage.setItem(draftStorageKey, JSON.stringify(storefront));
    } catch (error) {
      console.warn("Could not save the updated storefront draft:", error);
    }
  }, [storefront]);

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!active) return;
      setSession(currentSession);
      setIsCheckingSession(false);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setPublishError("We couldn't check your account. Please sign in again.");
      } else {
        setSession(data.session);
      }
      setIsCheckingSession(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const publishWithSession = useCallback(
    async (currentSession: Session) => {
      if (isPublishing) return;
      setIsPublishing(true);
      setPublishError("");

      try {
        const response = await fetch("/api/publish", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${currentSession.access_token}`,
          },
          body: JSON.stringify(storefront),
        });
        const result: unknown = await response.json();

        if (!response.ok) {
          if (response.status === 401) {
            setSession(null);
            setAuthMode("sign_in");
          }
          throw new Error(
            getErrorMessage(result) ??
              "We couldn't publish your storefront. Please try again.",
          );
        }

        if (
          typeof result !== "object" ||
          result === null ||
          !("url" in result) ||
          typeof result.url !== "string"
        ) {
          throw new Error("The publish response was incomplete. Please retry.");
        }
        setPublishedUrl(result.url);
      } catch (error) {
        setPublishError(
          error instanceof Error
            ? error.message
            : "We couldn't publish your storefront. Please try again.",
        );
      } finally {
        setIsPublishing(false);
      }
    },
    [isPublishing, storefront],
  );

  useEffect(() => {
    if (!session || autoPublishStarted.current) return;
    const shouldResumePublish =
      new URLSearchParams(window.location.search).get("publish") === "1";
    if (!shouldResumePublish) return;

    autoPublishStarted.current = true;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    queueMicrotask(() => void publishWithSession(session));
  }, [publishWithSession, session]);

  const selectedProduct = editingProduct
    ? storefront[editingProduct.collection][editingProduct.index]
    : undefined;

  function handlePublish() {
    setPublishError("");
    if (!session) {
      setAuthMode("sign_up");
      return;
    }
    void publishWithSession(session);
  }

  function handleAuthenticated(nextSession: Session) {
    setSession(nextSession);
    setAuthMode(null);
    void publishWithSession(nextSession);
  }

  async function handleSignOut() {
    setPublishError("");
    const { error } = await supabase.auth.signOut();
    if (error) {
      setPublishError("We couldn't sign you out. Please try again.");
      return;
    }
    setSession(null);
  }

  function handleProductOpen(location: ProductLocation) {
    if (mode === "edit") {
      setEditingProduct(location);
      return;
    }

    const product = storefront[location.collection][location.index];
    if (!product) return;
    const key = `${location.collection}-${product.id}`;
    const defaultExpanded =
      location.collection === "primary_products" && isSinglePrimaryRow;
    setProductExpansionOverrides((current) => ({
      ...current,
      [key]: !(current[key] ?? defaultExpanded),
    }));
  }

  function saveProduct(product: ProductItem) {
    if (!editingProduct) return;

    setStorefront((current) => {
      if (editingProduct.collection === "primary_products") {
        const primaryProducts = [...current.primary_products];
        primaryProducts[editingProduct.index] = product;
        return { ...current, primary_products: primaryProducts };
      }

      const bonusProducts = [...current.bonus_products];
      bonusProducts[editingProduct.index] = product;
      return { ...current, bonus_products: bonusProducts };
    });
    setEditingProduct(null);
  }

  function saveProfile(profile: CreatorProfile) {
    setStorefront((current) => ({ ...current, creator_profile: profile }));
    setIsEditingProfile(false);
  }

  function moveProduct(location: ProductLocation, direction: -1 | 1) {
    setProductListMessage("");
    setStorefront((current) => {
      const targetIndex = location.index + direction;
      if (location.collection === "primary_products") {
        const products = [...current.primary_products];
        if (targetIndex < 0 || targetIndex >= products.length) return current;
        [products[location.index], products[targetIndex]] = [
          products[targetIndex],
          products[location.index],
        ];
        return { ...current, primary_products: products };
      }

      const products = [...current.bonus_products];
      if (targetIndex < 0 || targetIndex >= products.length) return current;
      [products[location.index], products[targetIndex]] = [
        products[targetIndex],
        products[location.index],
      ];
      return { ...current, bonus_products: products };
    });
  }

  function addBonusToMain(index: number, targetIndex?: number) {
    if (storefront.primary_products.length >= 6) {
      setProductListMessage(
        "Your main list is full. Move a product to ideas before adding another.",
      );
      return;
    }

    setProductListMessage("");
    setStorefront((current) => {
      const product = current.bonus_products[index];
      if (!product || current.primary_products.length >= 6) return current;

      const primaryProducts = [...current.primary_products];
      const insertionIndex =
        targetIndex === undefined
          ? primaryProducts.length
          : Math.min(Math.max(0, targetIndex), primaryProducts.length);
      primaryProducts.splice(insertionIndex, 0, product);
      const bonusProducts = [...current.bonus_products];
      bonusProducts.splice(index, 1);
      return {
        ...current,
        primary_products: primaryProducts,
        bonus_products: bonusProducts,
        comparison_items: includeProductInComparisonItems(
          current.comparison_items ?? [],
          product,
        ),
      };
    });
  }

  function moveMainToIdeas(index: number) {
    if (storefront.primary_products.length <= 3) {
      setProductListMessage("Keep at least three products in your main list.");
      return;
    }
    if (storefront.bonus_products.length >= 6) {
      setProductListMessage(
        "Your product ideas list is full. Edit or promote an idea first.",
      );
      return;
    }

    setProductListMessage("");
    setStorefront((current) => {
      if (
        current.primary_products.length <= 3 ||
        current.bonus_products.length >= 6
      ) {
        return current;
      }
      const primaryProducts = [...current.primary_products];
      const [product] = primaryProducts.splice(index, 1);
      if (!product) return current;
      return {
        ...current,
        primary_products: primaryProducts,
        bonus_products: [...current.bonus_products, product],
        comparison_items: removeProductFromComparisonItems(
          current.comparison_items ?? [],
          product.id,
        ),
      };
    });
  }

  function handleProductDrop(targetIndex: number | null) {
    const source = draggedProduct;
    setDraggedProduct(null);
    if (!source) return;

    if (source.collection === "bonus_products") {
      addBonusToMain(source.index, targetIndex ?? undefined);
      return;
    }
    if (targetIndex === null || source.index === targetIndex) return;

    setProductListMessage("");
    setStorefront((current) => {
      const products = [...current.primary_products];
      const [product] = products.splice(source.index, 1);
      if (!product) return current;
      const insertionIndex =
        source.index < targetIndex ? targetIndex - 1 : targetIndex;
      products.splice(
        Math.min(Math.max(0, insertionIndex), products.length),
        0,
        product,
      );
      return { ...current, primary_products: products };
    });
  }

  function renderProduct(product: ProductItem, location: ProductLocation) {
    const productKey = `${location.collection}-${product.id}`;
    const isPrimary = location.collection === "primary_products";

    return (
      <ProductCard
        key={productKey}
        product={product}
        mode={mode}
        expanded={
          productExpansionOverrides[productKey] ??
          (mode === "preview" && isPrimary && isSinglePrimaryRow)
        }
        showIncludedByDefault={isPrimary && isSinglePrimaryRow}
        isDropTarget={
          isPrimary &&
          draggedProduct !== null &&
          (draggedProduct.collection !== location.collection ||
            draggedProduct.index !== location.index)
        }
        canMoveEarlier={location.index > 0}
        canMoveLater={
          location.index <
          (isPrimary
            ? storefront.primary_products.length
            : storefront.bonus_products.length) -
            1
        }
        canPromote={
          !isPrimary && storefront.primary_products.length < 6
        }
        canDemote={
          isPrimary &&
          storefront.primary_products.length > 3 &&
          storefront.bonus_products.length < 6
        }
        onOpen={() => handleProductOpen(location)}
        onEdit={() => setEditingProduct(location)}
        onBuy={() => setCheckoutProduct(product)}
        onMove={(direction) => moveProduct(location, direction)}
        onPromote={
          isPrimary ? undefined : () => addBonusToMain(location.index)
        }
        onDemote={
          isPrimary ? () => moveMainToIdeas(location.index) : undefined
        }
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData(
            "text/plain",
            `${location.collection}:${location.index}`,
          );
          setDraggedProduct(location);
        }}
        onDragEnd={() => setDraggedProduct(null)}
        onDrop={
          isPrimary ? () => handleProductDrop(location.index) : undefined
        }
      />
    );
  }

  const creator = storefront.creator_profile;

  return (
    <>
    <main className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onStartOver}
              aria-label="Back to creator intake"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-slate-400 hover:text-slate-950"
            >
              <ArrowLeft aria-hidden="true" size={17} />
            </button>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white">
              <Sparkles aria-hidden="true" size={18} />
            </span>
            <span className="hidden text-sm font-bold tracking-[0.12em] text-slate-900 sm:inline">
              SUPERPROFILE
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <div
              className="flex items-center rounded-xl bg-slate-100 p-1"
              role="group"
              aria-label="Storefront mode"
            >
              <button
                type="button"
                onClick={() => {
                  setMode("edit");
                  setProductExpansionOverrides({});
                }}
                aria-pressed={mode === "edit"}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition ${
                  mode === "edit"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Pencil aria-hidden="true" size={15} />
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("preview");
                  setProductExpansionOverrides({});
                }}
                aria-pressed={mode === "preview"}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition ${
                  mode === "preview"
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Eye aria-hidden="true" size={16} />
                Preview
              </button>
            </div>
            {session && (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                aria-label="Sign out"
                title="Sign out"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-violet-300 hover:text-violet-700"
              >
                <LogOut aria-hidden="true" size={17} />
              </button>
            )}
            <button
              type="button"
              onClick={handlePublish}
              disabled={isCheckingSession || isPublishing}
              aria-label="Publish storefront"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-violet-600 px-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-wait disabled:opacity-60 sm:px-4"
            >
              {isPublishing || isCheckingSession ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="animate-spin"
                  size={16}
                />
              ) : (
                <ArrowUpRight aria-hidden="true" size={16} />
              )}
              <span>
                {isPublishing
                  ? "Publishing"
                  : isCheckingSession
                    ? "Checking"
                    : "Publish"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
        {publishError && (
          <p
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {publishError}
          </p>
        )}
        {mode === "edit" && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm text-violet-950">
            <span className="font-medium">
              Editing mode · Select your profile or a product to customize it.
            </span>
            <span className="text-violet-700">
              {session?.user.email
                ? `Signed in as ${session.user.email}`
                : "Your changes save automatically"}
            </span>
          </div>
        )}

        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-xl sm:p-9">
          <div
            aria-hidden="true"
            className={`absolute -right-20 -top-32 h-72 w-72 rounded-full blur-3xl ${
              mode === "preview" ? "bg-blue-500/25" : "bg-violet-600/25"
            }`}
          />
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-violet-500 text-2xl font-bold text-white">
              {creator.display_name.trim().charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-violet-200">
                {creator.niche}
                {creator.handle
                  ? ` · ${creator.handle.startsWith("@") ? creator.handle : `@${creator.handle}`}`
                  : ""}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {creator.display_name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
                {creator.bio}
              </p>
            </div>
            {mode === "edit" && (
              <button
                type="button"
                onClick={() => setIsEditingProfile(true)}
                className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 sm:self-center"
              >
                <Pencil aria-hidden="true" size={15} />
                Edit profile
              </button>
            )}
          </div>
        </section>

        <div className="mb-5 mt-9 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-violet-700">
              {mode === "preview"
                ? "A storefront made for your audience"
                : "A focused first lineup"}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              {mode === "preview" ? "Explore the products" : "Your products"}
            </h2>
          </div>
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-medium text-slate-500 shadow-sm">
            {mode === "edit"
              ? `${storefront.primary_products.length} / 6 main products`
              : `${storefront.primary_products.length} products`}
          </span>
        </div>

        {mode === "edit" && (
          <p className="mb-3 text-sm text-slate-500">
            Drag products to reorder, or add product ideas below. Main list limit: six.
          </p>
        )}
        <section
          ref={productGridRef}
          onDragOver={(event) => {
            if (mode === "edit" && draggedProduct) event.preventDefault();
          }}
          onDrop={(event) => {
            if (mode !== "edit" || !draggedProduct) return;
            event.preventDefault();
            handleProductDrop(null);
          }}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
          aria-label="Main products"
        >
          {storefront.primary_products.map((product, index) =>
            renderProduct(product, { collection: "primary_products", index }),
          )}
        </section>

        {productListMessage && (
          <p
            role="status"
            className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            {productListMessage}
          </p>
        )}

        {mode === "edit" && storefront.bonus_products.length > 0 && (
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
                  Drag an idea into the main list or add it with the button ·{" "}
                  {storefront.bonus_products.length} remaining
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
              <div className="grid gap-4 border-t border-slate-100 bg-slate-50 p-4 md:grid-cols-2 lg:grid-cols-3 sm:p-5">
                {storefront.bonus_products.map((product, index) =>
                  renderProduct(product, { collection: "bonus_products", index }),
                )}
              </div>
            )}
          </section>
        )}

        {mode === "edit" && storefront.bonus_products.length === 0 && (
          <p className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-4 text-sm text-slate-500">
            All product ideas are in your main list.
          </p>
        )}

        <ProductComparison
          products={storefront.primary_products}
          items={storefront.comparison_items ?? []}
          editable={mode === "edit"}
          onChange={(comparisonItems: ProductComparisonItem[]) =>
            setStorefront((current) => ({
              ...current,
              comparison_items: comparisonItems,
            }))
          }
        />

        {mode === "preview" && !isSinglePrimaryRow && (
          <p className="mt-7 text-center text-sm text-slate-500">
            Select a product to see what&apos;s included.
          </p>
        )}
      </div>

      {editingProduct && selectedProduct && (
        <ProductEditor
          key={`${editingProduct.collection}-${editingProduct.index}`}
          product={selectedProduct}
          onClose={() => setEditingProduct(null)}
          onSave={saveProduct}
        />
      )}

      {isEditingProfile && (
        <ProfileEditor
          profile={creator}
          onClose={() => setIsEditingProfile(false)}
          onSave={saveProfile}
        />
      )}

      {checkoutProduct && (
        <DemoCheckout
          product={checkoutProduct}
          onClose={() => setCheckoutProduct(null)}
        />
      )}
    </main>
    {authMode && (
      <AuthDialog
        key={authMode}
        open
        initialMode={authMode}
        redirectTo="/?publish=1"
        onClose={() => setAuthMode(null)}
        onAuthenticated={handleAuthenticated}
        onOAuthFailure={() => setPublishError("")}
      />
    )}
    {publishedUrl && (
      <PublishSuccessDialog
        url={publishedUrl}
        onClose={() => setPublishedUrl("")}
      />
    )}
    </>
  );
}
