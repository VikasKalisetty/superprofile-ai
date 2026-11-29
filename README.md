# SuperProfile AI Storefront Generator

SuperProfile AI helps creators turn their niche, audience, and expertise into a polished storefront draft. A creator can describe what they make (or provide an Instagram handle), receive AI-generated profile copy and product concepts with INR pricing, edit and preview the result, then publish a shareable page.

The app is designed to make the first step of selling simpler: creators do not need to start with a blank page or know how to package and price their expertise. Storefront products are offer concepts with descriptions and deliverables; the app does not create the actual ebook/course files or process payments. The public page currently presents a demo purchase interaction and directs customers to contact the creator.

## How it works

1. **Describe the creator business.** On the home page, provide a short description, an Instagram handle, or both. Choose an audience-size tier and customer-facing language (English, Hinglish, or Hindi).
2. **Generate a storefront draft.** The server validates the request. If only an Instagram handle is provided, it attempts to read public Open Graph profile metadata. If Instagram does not provide usable metadata, the app asks for a short description instead of failing. The configured AI provider generates creator profile copy, three primary products, and four additional product ideas.
3. **Validate and edit.** The result is checked against shared Zod schemas before it is shown. In the studio, creators can edit their profile and product details, reorder products, promote ideas into the main lineup, adjust a product comparison table, and preview the customer-facing page. A single product can be regenerated without replacing the rest of the draft.
4. **Publish.** Publishing requires a Supabase-authenticated account. The server validates the final storefront and inserts it into Supabase with a generated slug and the owner's user ID.
5. **Share and manage.** The storefront is available at `/<slug>`. The creator dashboard at `/dashboard` lists storefronts owned by the signed-in user. An unpublished draft is kept in browser `sessionStorage` so it can be resumed in that browser session.

## Tech stack

| Area | Technology | Use |
| --- | --- | --- |
| Web framework | Next.js 16 App Router | Pages, layouts, server-rendered routes, and API route handlers |
| UI | React 19, TypeScript | Interactive intake, editing studio, dialogs, and typed application code |
| Styling | Tailwind CSS 4 | Responsive layout, theme tokens, and component styling |
| AI | Sarvam (`sarvam-105b`) or Google Gemini (`gemini-4-hydrogen`) | Structured storefront and single-product generation |
| Validation | Zod 4 | Request validation and validation of generated, edited, and stored storefront data |
| Data and authentication | Supabase JS | User authentication and persistence of published storefronts |
| Icons | Lucide React | Interface icons |
| Hosting | Vercel-compatible Next.js deployment | Production hosting (deployment configuration is managed outside the app code) |

## Architecture

The app uses the Next.js App Router. UI routes live in `src/app`, reusable UI in `src/components`, and shared integrations, schemas, and helpers in `src/lib`. The browser handles interactive editing and Supabase sign-in; API routes perform AI calls and authenticated publishing on the server.

```text
Creator's browser
  ├── /                         Intake and generation state
  ├── StorefrontStudio          Edit, reorder, preview, and publish
  ├── /dashboard               Signed-in creator's published stores
  └── /<slug>                  Public, read-only storefront
          │
          ├── /api/generate             Validate input → optional Instagram lookup → AI → validate output
          ├── /api/regenerate-product   Validate product context → AI → validate replacement product
          └── /api/publish              Verify Supabase user → validate store → insert store row
                    │
                    ├── Sarvam or Gemini
                    └── Supabase Auth and `storefronts` table
```

### Route and component map

| Path / file | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Client-side intake flow; handles input, generation/loading states, fallback and error messages, auth status, and restoration of a local draft. Calls `/api/generate` and passes validated data to the studio. |
| `src/components/StorefrontStudio.tsx` | Main creator workspace. Owns the editable storefront state, edit/preview modes, product ordering and promotion, comparison settings, local draft persistence, product regeneration, authentication prompts, and publish flow. |
| `src/components/ProductComparison.tsx` | Displays and edits the comparison table for primary products. |
| `src/components/AuthDialog.tsx` | Supabase sign-in/sign-up UI used when authentication is needed. |
| `src/components/SuperProfileLogo.tsx` | Shared brand mark and wordmark. |
| `src/app/dashboard/page.tsx` | Loads the signed-in user's storefront records from Supabase and links to the public pages. It can also offer to continue a draft saved in the current browser. |
| `src/app/[slug]/page.tsx` | Server-rendered public storefront. Fetches the row by slug, validates stored content, renders primary products and comparison information, and returns a not-found page for unknown slugs. |
| `src/app/api/generate/route.ts` | Validates intake input, rejects empty or likely gibberish descriptions, optionally fetches Instagram Open Graph metadata, builds the generation prompt, and returns validated storefront JSON. AI failures return a friendly service error after a retry. |
| `src/app/api/regenerate-product/route.ts` | Validates creator/product context, asks the AI for one meaningfully different product, and validates the returned product before responding. |
| `src/app/api/publish/route.ts` | Extracts and verifies the Supabase bearer token, validates the storefront, generates a slug, and inserts the content with its `owner_id`. |
| `src/app/layout.tsx`, `src/app/globals.css` | Shared HTML layout, font setup, metadata, global styles, and Tailwind theme colors. |

### Shared libraries

- **`src/lib/schema.ts`** defines Zod schemas and inferred TypeScript types for creator profiles, products, comparison rows, complete storefronts, and the stricter initial AI-generation response. This is the contract used at browser/API/database boundaries. A storefront has 3–6 primary products and up to 6 bonus products; initial generation expects exactly 3 primary products and 4 ideas.
- **`src/lib/gemini.ts`** is the AI provider adapter. It selects Sarvam or Gemini from environment configuration, sends JSON-oriented prompts, applies a 12-second timeout, parses the provider response, validates the parsed value through the supplied validator, and retries when requested by the caller.
- **`src/lib/supabase.ts`** initializes the Supabase client from the public project URL and anon key. It also creates a client that forwards a verified user's access token for authenticated writes.
- **`src/lib/product-comparison.ts`** builds default comparison rows from product deliverables and updates product inclusion when items move between collections.

### Data lifecycle

The generated draft lives in React state and is backed up in `sessionStorage`; it is not persisted to the database until publish. On publish, the API inserts a row into the Supabase `storefronts` table with a `slug`, `owner_id`, and JSON `content` payload (plus the table's creation timestamp). The public route reads that content by slug. The dashboard filters rows by the current authenticated user's ID. Supabase Row Level Security must allow public reads for published stores and restrict inserts to the authenticated owner.

The public URL is `/<slug>` in this implementation. Only `primary_products` are shown to customers; bonus ideas remain creator-side until promoted into the primary lineup. Checkout is demonstrative and does not charge a customer.

## Local setup

### Requirements

- Node.js compatible with the installed Next.js version
- npm
- A Supabase project with Authentication enabled and a `storefronts` table configured
- An API key for either Sarvam or Gemini

### Install and run

From the project directory (`superprofile-ai/`):

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other available scripts:

```bash
npm run build   # Build the production app
npm run start   # Serve a production build
npm run lint    # Run ESLint
```

### Environment variables

Create `.env.local` in this directory. Configure the provider selected by `AI_PROVIDER`:

```dotenv
AI_PROVIDER=sarvam
SARVAM_API_KEY=your_sarvam_api_key
# Or set AI_PROVIDER=gemini and provide GEMINI_API_KEY instead.
GEMINI_API_KEY=your_gemini_api_key

NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_or_publishable_key
```

`AI_PROVIDER` accepts `sarvam` or `gemini`. If it is omitted, the server selects Sarvam when `SARVAM_API_KEY` is present and otherwise selects Gemini. Keep `.env.local` and all secret API keys out of version control. The Supabase URL should be the project URL, without a `/rest/v1/` suffix.

### Supabase setup

Create a `storefronts` table with these columns:

| Column | Type | Notes |
| --- | --- | --- |
| `slug` | `text` | Primary key; generated during publish |
| `owner_id` | `uuid` | Foreign key to `auth.users(id)`; set from the verified user |
| `content` | `jsonb` | Validated storefront data |
| `created_at` | `timestamptz` | Defaults to `now()` |

Enable Row Level Security. Public storefront pages need `SELECT` access for `anon` and `authenticated`; inserts should be restricted to authenticated users with `auth.uid() = owner_id`. Configure Supabase Auth redirect URLs for local development and your deployed origin, and enable whichever sign-in providers you intend to use in the app.

## Important behavior and current limits

- Instagram access is a best-effort public metadata lookup. Instagram may block or omit metadata; in that case the creator can continue with a text description.
- AI-generated product entries describe offers; they do not generate the digital deliverables themselves.
- “Buy” is a demonstration state, not payment processing. No order, payment, or fulfillment system is connected.
- Drafts are browser-session data until published. The dashboard only lists published storefront rows associated with the signed-in user.
- Storefront content is validated when generated, submitted for publish, and loaded from storage so malformed provider or database data is rejected at the boundary.

## Repository structure

```text
src/
├── app/
│   ├── [slug]/page.tsx            # Public storefront
│   ├── api/
│   │   ├── generate/route.ts      # Generate a full draft
│   │   ├── publish/route.ts       # Authenticated persistence
│   │   └── regenerate-product/route.ts
│   ├── dashboard/page.tsx         # Creator portal
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                   # Intake and studio entry
├── components/
│   ├── AuthDialog.tsx
│   ├── ProductComparison.tsx
│   ├── StorefrontStudio.tsx
│   └── SuperProfileLogo.tsx
└── lib/
    ├── gemini.ts                  # Sarvam/Gemini adapter
    ├── product-comparison.ts
    ├── schema.ts                  # Zod contracts and TS types
    └── supabase.ts                # Supabase clients
```
