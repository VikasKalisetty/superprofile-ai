# SuperProfile AI Storefront Generator — Complete Build Guide & Conversation Reference

> **Purpose:** Self-contained specification, architecture, sequential VS Code AI prompts, troubleshooting notes, and deliverables checklist for the **SuperProfile (Cosmofeed Technologies) Product Manager (AI-Native, 0→1)** take-home assignment.

---

## 1. Assignment Brief Summary

* **Company:** SuperProfile by Cosmofeed Technologies
* **Hiring Manager:** Vijai Kanth Panthail, Head of Product & Design
* **Timebox:** ~72 hours from receipt (target ~8–10 hours of focused effort)
* **One-Line Goal:** Build a working web product that turns a creator's Instagram handle (`@username`) or a short self-description into a ready-to-publish storefront, show it working end-to-end on a live public URL (mobile-friendly), and explain every product decision.

### Core Problem
Over 2M creators use SuperProfile (mostly India's long-tail micro-creators with 5K–100K followers in fitness, finance, cooking, design, exam prep, astrology, fashion). New creators stall on a blank storefront because they don't know:
1. **What to sell** (turning skills/content into paid offers)
2. **How to price it** (INR pricing appropriate for their niche, audience size, and format)
3. **How to write their page** (bio, product titles, and descriptions that convert)

### Target Personas
* **Primary — Indian Micro-Creator:** 5K–100K followers on Instagram/YouTube, mobile-first, non-technical, comfortable in English/Hindi/Hinglish, price-sensitive audience, never priced a product before.
* **Secondary — Expert Without an Audience Yet:** Coach, teacher, or professional with real skills but small following; describes themselves in 1–2 sentences.

### Core Must-Haves
* Input: Instagram handle and/or short self-description, with a clear fallback when Instagram can't be read.
* AI-generated creator bio.
* 2–4 product ideas, each with format (ebook, cohort course, 1:1 call, community, template pack, webinar) and India-appropriate INR pricing.
* Description for each product.
* Rendered landing page with a public, shareable URL.
* Creator can edit any field and regenerate the whole page or a single product.
* Works well on a mobile screen.
* Real LLM calls (no mocked/hard-coded outputs).
* Graceful handling of bad, empty, private, or ambiguous inputs and LLM failures.

### Evaluation Weights
| Area | Weight |
| :--- | :--- |
| Problem thinking & product judgment | 30% |
| Execution (live link, reliability, edge cases) | 25% |
| UX & UI craft (mobile-first, share-worthy page, rejected alternative shown) | 20% |
| Communication & reasoning about decisions (Decision Doc + Loom) | 15% |
| AI usage quality (structured validated output, prompts, fallbacks) | 10% |

---

## 2. Chosen Product Strategy & Locked-In UX Blueprint

**Selected Approach:** **Approach 1 — Zero-Friction Guided Onboarding + Transparent INR Pricing Rationale** (with Hinglish/Hindi language toggles).

### Screen 1: Creator Intake (QuillBot-Inspired Card)
* **Background:** Full-bleed subtle mosaic grid of Indian creator lifestyle images (fitness, cooking, finance, design, coaching) with a dark frosted glass overlay (`bg-slate-950/70 backdrop-blur-sm`) so the center card stands out cleanly.
* **Centerpiece Card:** One clean, elevated rounded rectangle inspired by QuillBot's distraction-free workspace:
  * **Top Rounded Block:** Input for Instagram handle (`@username`) or profile URL.
  * **Middle Divider:** Horizontal `——— OR ———` separator.
  * **Bottom Text Box:** Multi-line description box (*"Tell us what you create, teach, or talk about in 1–2 lines..."*).
  * **Quick-Tap Pills:** Audience tier (`<5K`, `5K–25K`, `25K–100K`) and Language/Tone (`English`, `Hinglish`, `Hindi`).
* **Smart Fallback:** If an Instagram handle is private, non-existent, or restricted, display an inline warm-amber banner inside the card (*"We couldn't read this Instagram profile directly..."*) and auto-focus the bottom text box—never show a broken page.

### Screen 2: Dual-Mode Storefront Studio
* **Sticky Top Navigation Bar:**
  * **Left:** Back arrow + `Editing Mode` status badge (pencil icon).
  * **Right:** `Regenerate All`, **`Preview Storefront`** (eye icon), and **`Publish`**.
* **Mode A — Editable Canvas (Default):**
  * Subtle dashed editor border + helper banner (*"Drag handles to reorder, click any card to edit, or unlock more ideas below."*).
  * **Inline-Editable Creator Header:** Click display name or bio to edit directly.
  * **Drag-and-Drop Product Canvas (`@dnd-kit`):**
    * Displays 3 active product cards. Drag listener attached **only** to the `⋮⋮` drag handle so mobile vertical scrolling never conflicts with dragging.
    * Clicking a card opens a slide-over drawer (desktop) / bottom sheet (mobile) to edit Title, Format, Price (₹), Description, and `whats_included` deliverables.
    * Each card includes an expandable **"Why ₹X?"** pricing rationale pill, a single-card **Regenerate** button, and a **Remove (`×`)** button.
  * **Bottom Collapsible Unlocker:** Rounded accordion (`+ Unlock More Product Ideas`) that expands smoothly to reveal 3–6 additional AI-generated products. Each can be clicked to edit, dragged into the active store, or added via `+ Add to Store`.
  * **Soft Conversion Guardrail:** If >4 products are active, show a gentle tip: *"Tip: Storefronts with 2–4 focused products convert best."*
  * **Floating Scroll Action Button:** Small floating pill near the bottom (`↓ Scroll down` / `↓ More ideas`) that smoothly scrolls down; auto-hides near the bottom of the page. Standard scrolling works normally alongside it.
* **Mode B — Customer Preview Mode:**
  * Clicking **`Preview Storefront`** strips away **all** editor UI (dashed borders, drag handles, edit buttons, regenerate buttons, pricing rationales, collapsible bonus tray).
  * Shows only a minimal floating top-right pill: `← Back to Editor` and `Publish & Share`.
  * Displays the clean customer-facing storefront.
  * **Expandable Product Cards:** Clicking any product expands it in place (accordion) to show:
    1. Full product description
    2. **"What you'll get"** — 3–4 crisp AI-generated bullet points
    3. Full-width bottom CTA button: **`Buy Now — ₹{price}`**
  * Clicking `Buy Now` opens a polished Demo Checkout sheet (*"Demo Checkout — On SuperProfile, your customer completes UPI/Card payment for ₹{price} here"*) so there are zero dead ends.

### Screen 3: Public Shareable Storefront (`/s/[slug]`)
* Fetches saved JSON from Supabase by `slug`.
* Renders the exact same clean `<CustomerStorefrontView />` component (expandable "What you'll get" cards + `Buy Now` demo checkout) with zero editor chrome.
* Includes OpenGraph metadata for clean WhatsApp link previews and a friendly 404 fallback linking back to `/`.

---

## 3. Tech Stack & Local Setup (VS Code)

* **Framework:** Next.js (App Router, TypeScript) + Tailwind CSS *(chosen over Streamlit for consumer-grade mobile UX, touch drag-and-drop, clean `/s/[slug]` URLs, and instant-on Vercel hosting)*
* **LLM:** Sarvam AI (`sarvam-105b`) by default, with Gemini available as an alternate provider
* **Validation:** `zod`
* **Drag-and-Drop:** `@dnd-kit/core` + `@dnd-kit/sortable`
* **Icons:** `lucide-react`
* **Database:** Supabase (Free Tier, `ap-south-1` Mumbai region)
* **Deployment:** Vercel (connected to GitHub)

### Install Packages
```bash
npm install @google/genai @supabase/supabase-js @dnd-kit/core @dnd-kit/sortable lucide-react zod
```

### Environment Variables (`.env.local` — NEVER commit to GitHub)
```env
AI_PROVIDER=sarvam
SARVAM_API_KEY=your_sarvam_api_key
GEMINI_API_KEY=your_google_ai_studio_key
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
```
*(Note: Ensure `NEXT_PUBLIC_SUPABASE_URL` does NOT end with `/rest/v1/`.)*
*(Set `AI_PROVIDER=gemini` to use the Gemini provider instead.)*

### Supabase SQL Schema (Run in Supabase → SQL Editor)
```sql
CREATE TABLE IF NOT EXISTS storefronts (
  slug TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE storefronts
  ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE storefronts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read" ON storefronts;
CREATE POLICY "Allow public read" ON storefronts
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow public insert" ON storefronts;
DROP POLICY IF EXISTS "Allow owner insert" ON storefronts;
CREATE POLICY "Allow owner insert" ON storefronts
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = owner_id);
```
The app allows guests to generate and edit a draft, but publishing requires a
signed-in Supabase user. The authenticated insert policy stores that user's ID
with the storefront. If you already created the table, run this updated SQL to
add `owner_id` and replace the old public-insert policy. Existing rows have no
owner until you backfill `owner_id`; they remain public but will not appear in
an owner's dashboard automatically.

### Supabase Authentication Setup

In Supabase → Authentication → URL Configuration, allow the local and deployed
absolute redirect URLs used by the app, including
`http://localhost:3000/dashboard` and `http://localhost:3000/?publish=1`.
Enable Google and Azure (Microsoft) under Authentication → Providers, configure
their client credentials, and register Supabase's
`https://<project-ref>.supabase.co/auth/v1/callback` URL with each provider.

---

## 4. Structured JSON Schema

Each generated product is a complete, editable offer concept: the title,
format, INR price, pricing rationale, description, 3–4 deliverables, and CTA
are populated in the first draft. This does not generate a downloadable
ebook/course file or connect payment processing; the public storefront makes
that checkout limitation explicit.

The generator starts each draft with exactly 3 primary products and 4 product
ideas. In the editor, a storefront can contain 3–6 primary products and 0–6
ideas. Creators can reorder products, promote ideas into the primary lineup,
and move primary products back to ideas; the editor prevents fewer than 3 or
more than 6 primary products. Only primary products appear on the published
storefront.

The editor seeds a product comparison table from the primary products'
`whats_included` bullets. Creators can rename comparison rows, add or remove
rows, and mark which primary products include each item. The optional
`comparison_items` field saves those choices with the draft and published
storefront.

```json
{
  "creator_profile": {
    "display_name": "string",
    "handle": "string (optional)",
    "niche": "string",
    "bio": "string (max ~220 chars, trust-building, mobile-friendly)",
    "language": "English | Hinglish | Hindi"
  },
  "primary_products": [
    {
      "id": "prod_1",
      "title": "30-Day Home Fat Loss Blueprint",
      "format": "Ebook",
      "price_inr": 299,
      "pricing_rationale": "Impulse-buy tier for a 15K fitness audience trying their first paid guide.",
      "description": "A no-equipment daily workout and Indian meal plan built for busy schedules.",
      "whats_included": [
        "30-day progressive bodyweight workout tracker (PDF)",
        "High-protein vegetarian & non-veg Indian meal swaps",
        "10-minute mobility & warm-up routine checklist",
        "Lifetime access to future plan updates"
      ],
      "cta_label": "Buy Now"
    }
  ],
  "bonus_products": [
    "...3 to 6 additional product objects with the exact same schema..."
  ]
}
```

---

## 5. Sequential Build Prompts for VS Code AI Assistant

### Current Progress Checkpoint
* [x] Supabase project created & `.env.local` populated
* [x] Pass 1 files generated & `npm run dev` running
* [ ] **Immediate Next Step:** Apply the **Pass 1 Fix Prompt** below to resolve the `/api/generate` 503 error, re-verify with `curl`, then proceed sequentially through Prompts 2, 3, and 4.

---

### Pass 1 Fix Prompt (Fix `/api/generate` 503 Error & Expose Logs)
```text
In src/app/api/generate/route.ts:
1. Log the full underlying error on every failed attempt using console.error("Gemini attempt failed:", error) so the real error message prints in the terminal.
2. Check the @google/genai call:
   - Ensure it initializes with: const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
   - Use the configured AI provider. Sarvam uses `POST https://api.sarvam.ai/v1/chat/completions` with model `sarvam-105b`; Gemini uses `gemini-4-hydrogen`.
   - If responseSchema is causing a 400 error (e.g., unsupported fields like maxLength or minItems), remove responseSchema and rely on responseMimeType: "application/json" + clear JSON instructions in the system prompt + Zod validation on the parsed JSON.
3. In src/lib/schema.ts, make sure bio auto-truncates or allows up to 220 chars so minor length overruns don't trigger a 503 failure.
```

**Verify Pass 1 with `curl` (in a second terminal tab while `npm run dev` is running):**
```bash
curl -X POST http://localhost:3000/api/generate   -H "Content-Type: application/json"   -d '{"description": "I teach home workouts and high-protein Indian veg recipes, 25k followers", "audienceTier": "25K-100K", "language": "Hinglish"}'
```

---

### Prompt 1 (Reference — Full Backend Specification)
```text
Build the backend types, Supabase client, and API routes for a Next.js App Router (TypeScript) project called SuperProfile AI Storefront Generator.

1. Shared Types & Zod Schema (src/lib/schema.ts):
Define Zod schemas and TypeScript types for StorefrontData:
- creator_profile: { display_name: string, handle?: string, niche: string, bio: string (max 220 chars), language: "English" | "Hinglish" | "Hindi" }
- ProductItem: { id: string, title: string, format: "Ebook" | "Template Pack" | "1:1 Call" | "Webinar" | "Cohort Course" | "Community", price_inr: number, pricing_rationale: string, description: string, whats_included: string[] (3 to 4 crisp bullet points), cta_label: string }
- primary_products: array of 3 ProductItem
- bonus_products: array of 3 to 6 ProductItem

2. Supabase Client (src/lib/supabase.ts):
Initialize @supabase/supabase-js using NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.

3. POST /api/generate (src/app/api/generate/route.ts):
- Accepts { instagramHandle?: string, description?: string, audienceTier?: string, language?: string }.
- Input Validation: If both instagramHandle and description are empty, or if the input is pure gibberish/random characters, return a clean 400 JSON error with a friendly message asking for a clearer 1-sentence description.
- Instagram Handle Handling: If an instagramHandle is provided without a description, attempt a lightweight fetch (3-second timeout) to check public OpenGraph metadata (og:title / og:description). If blocked, private, or non-existent, do NOT crash—return { fallbackRequired: true, message: "We couldn't read this Instagram profile directly (it may be private or restricted). Add 1 line about your niche below to generate your store instantly." } with status 200.
- AI Call: Use Sarvam (`sarvam-105b`) or Gemini (`gemini-4-hydrogen`) with JSON-only instructions and Zod validation on parsed output.
- System Prompt Rules: Act as a monetization strategist for Indian micro-creators (5K–100K followers). Generate realistic INR pricing (e.g., ₹199–₹299 starter, ₹499–₹999 core, ₹1,499–₹2,999 high-touch 1:1/cohort), a 1-sentence pricing_rationale tailored to Indian audience sensitivity, conversion-focused copy in the requested language (English/Hinglish/Hindi), 3 primary_products, and 4 bonus_products (each with 3–4 whats_included deliverables).
- Validate the LLM output with Zod. If the LLM times out (12s) or fails validation, retry once; if it still fails, log the error and return a friendly 503 message.

4. POST /api/regenerate-product (src/app/api/regenerate-product/route.ts):
- Accepts { creatorProfile, existingProduct, existingTitles } and returns 1 fresh ProductItem JSON validated with Zod.

5. POST /api/publish (src/app/api/publish/route.ts):
- Accepts StorefrontData, generates a clean URL-safe slug (e.g., display-name-xxxx), inserts into Supabase storefronts, and returns { slug, url }.
```

---

### Prompt 2 — Screen 1 (Creator Mosaic + QuillBot-Style Intake)
```text
Build the landing / intake experience on src/app/page.tsx (mobile-first, Tailwind CSS, Lucide icons) that transitions to the Storefront Studio once generated.

Visual Design for Screen 1:
- Background: A full-bleed, subtle 3x3 / 4x3 collage grid of Indian creator lifestyle images (fitness, cooking, finance, design, coaching—use clean Unsplash image URLs with a soft dark frosted glass overlay bg-slate-950/70 backdrop-blur-sm) so the center card pops cleanly on both mobile and desktop.
- Centerpiece Card (QuillBot-inspired clean workspace): A single elevated white rounded-3xl card (max-w-xl w-full) with a crisp header: "Turn your audience into a storefront in 60 seconds."
- Top Rounded Block: Input box with an Instagram icon for pasting an @username or instagram.com/... URL.
- Middle Divider: A clean horizontal "OR" separator.
- Bottom Text Box: A multi-line textarea ("Tell us what you create, teach, or talk about in 1–2 lines... e.g., I teach home workouts & Indian veg protein recipes to busy professionals").
- Quick-Tap Pills below the textarea:
  - Audience size: <5K, 5K–25K, 25K–100K
  - Tone/Language: English, Hinglish, Hindi
- Primary CTA button: "Generate My Storefront" (disabled with subtle helper text if both inputs are empty).
- Smart Fallback UX: If /api/generate returns fallbackRequired: true, display a warm amber inline banner inside the card with the returned message and auto-focus the bottom textarea—never show a broken screen.
- Loading State: While generating, show a stepped progress indicator ("Analyzing your niche..." -> "Pricing products for Indian audiences..." -> "Writing your storefront...").
- State Handoff: Once /api/generate succeeds, store the generated StorefrontData in state (and sessionStorage as backup) and render the StorefrontStudio component.
```

---

### Prompt 3 — Screen 2 (Dual-Mode Drag-and-Drop Studio + Clean Customer Preview)
```text
Build the Screen 2 Storefront Studio (src/components/StorefrontStudio.tsx) with two distinct modes toggled from the top-right action bar: Edit Mode (default) and Customer Preview Mode.

1. Sticky Top Bar:
- Left: Back arrow + status pill ("Editing Mode" with pencil icon).
- Right:
  - "Regenerate All" button (calls /api/generate again with current inputs).
  - "Preview Storefront" button (eye icon) — switches to Customer Preview Mode.
  - "Publish" primary button — calls /api/publish and opens a share modal with the live /s/[slug] link, Copy Link button, and Share on WhatsApp button.

2. Mode A: Editable Canvas (Default):
- Give the storefront container a subtle dashed border and a compact helper banner: "Drag handles to reorder, click any card to edit, or unlock more ideas below."
- Editable Creator Header: Clicking the display name or bio turns it into an inline input/textarea.
- Drag-and-Drop Active Products (@dnd-kit/core + @dnd-kit/sortable):
  - Render the active products (primary_products) as sortable cards. Attach the drag listeners ONLY to the drag handle icon on the left so mobile touch scrolling still works smoothly.
  - Each card shows: Title, Format badge, Price in ₹, Description, an expandable "Why ₹X?" pricing rationale pill, a Regenerate icon button (calls /api/regenerate-product for just that card), and a Remove (×) button.
  - Clicking anywhere else on a product card opens a clean slide-over drawer (desktop) / bottom sheet (mobile) to edit Title, Format, Price (₹), Description, and the whats_included bullet list.
- Bottom Collapsible Unlocker:
  - Below the active storefront, render a rounded collapsible accordion button: "+ Unlock More Product Ideas (X available)".
  - Clicking it expands smoothly to reveal the bonus_products. Each bonus card can be clicked to edit, dragged into the active storefront, or added with a single "+ Add to Store" button.
  - If the creator adds more than 4 active products, show a gentle non-blocking tip: "Tip: Storefronts with 2–4 focused products convert best."
- Floating Scroll Action Button:
  - Add a small floating pill at the bottom center ("↓ Scroll down" / "↓ More ideas") that smoothly scrolls the window down by 400px on click. Automatically hide it when the user scrolls near the bottom of the page.

3. Mode B: Customer Preview Mode:
- When "Preview Storefront" is clicked, completely hide all editor chrome (dashed borders, drag handles, edit buttons, regenerate buttons, pricing rationales, and the collapsible bonus tray).
- Show only a minimal floating pill at the top right: "← Back to Editor" and "Publish & Share".
- Render a clean, reusable <CustomerStorefrontView data={storefrontData} /> component (src/components/CustomerStorefrontView.tsx) showing the creator's avatar initials, display name, niche pill, bio, and active products.
- Expandable Product Cards: Clicking any product card in Customer Preview smoothly expands it (accordion) to show the full description, a "What you'll get" checklist (whats_included), and a full-width bottom button: "Buy Now — ₹{price}".
- Clicking "Buy Now" opens a polished modal/bottom sheet: "Demo Checkout — On SuperProfile, your customer completes UPI/Card payment for ₹{price} here."
```

---

### Prompt 4 — Screen 3 (Public Shareable Route `/s/[slug]`)
```text
Build the public shareable storefront route at src/app/s/[slug]/page.tsx.

- Fetch the storefront row from Supabase by slug on the server (set export const dynamic = "force-dynamic" so newly published stores load immediately).
- If the slug does not exist, render a clean, friendly 404 state with a button to "Create your own AI Storefront" linking back to /.
- Render the exact same <CustomerStorefrontView /> component built in Pass 3 (with expandable "What you'll get" cards and the Buy Now demo sheet), with zero editor chrome.
- Add a subtle footer: "Powered by SuperProfile AI" and a top-right small share icon so visitors or creators can copy the page URL.
- Configure dynamic Next.js generateMetadata so sharing the link on WhatsApp shows the creator's name and bio in the link preview.
```

---

## 6. Deployment & Pre-Submission Checklist

### Deploy to Vercel
1. Verify `.env.local` is in `.gitignore` (never push API keys).
2. Push repo to GitHub with a concise `README.md` (setup steps + tech stack + AI tools used).
3. Import GitHub repo into **Vercel** → add `GEMINI_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Environment Variables → Deploy.

### Mobile QA Checklist (Test on Your Phone)
- [ ] **Happy Path:** Enter a Hinglish description → check INR pricing & "Why ₹X?" rationale → drag to reorder → unlock bonus ideas → edit 1 card → toggle `Preview Storefront` → expand card to see "What you'll get" → click `Buy Now` → Publish → open `/s/[slug]` in incognito.
- [ ] **Private/Invalid Instagram Handle:** Enter `@this_account_does_not_exist_999` → confirm amber inline fallback appears without crashing.
- [ ] **Gibberish / Empty Input:** Test empty submit and `asdfghjkl` → confirm clean validation prompt.
- [ ] **Single-Product Regenerate:** Regenerate one card and verify other cards remain untouched.

### Required Deliverables
1. **Live Working URL** (must stay live for at least 2 weeks).
2. **Public GitHub Repo Link** (with short `README.md`, zero committed API keys).
3. **Decision Doc (2–3 pages, PDF or open view link):**
   * Problem understanding & assumptions
   * User flow diagram + **Rejected Alternative** (e.g., *considered a QuillBot-style side-by-side split screen for input + live preview, rejected it because Indian micro-creators are mobile-first and split screens break on 375px viewports*)
   * Key product decisions & trade-offs (e.g., *pre-generating 6–7 products in 1 LLM call for 0ms bonus unlock; skipping fragile Instagram scraping in favor of graceful fallback*)
   * What you deliberately did NOT build (payments, auth, complex theme builder)
   * How the AI works (prompting, JSON structure, Zod validation, retry/fallback)
   * Success metrics (e.g., *D1 Store Publish Rate*, *Median Time to First Published Store* with target lifts and measurement plan)
   * Brief GTM / launch thought + What you'd build next in 2 more weeks
4. **Loom Walkthrough (5–10 mins):** End-to-end live demo + at least one edge case handled + reasoning behind key trade-offs.
