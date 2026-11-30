# SuperProfile AI Storefront — Decision Doc Source

> **Instructions for the document-generating LLM:** Turn this source into a polished product decision document of 2–3 pages maximum (target 900–1,050 words). Preserve the distinction between implemented functionality and the drag-and-drop concept below. Keep proposed metrics clearly labeled as hypotheses/targets, not achieved results. Do not invent user research, adoption data, launch results, or product capabilities. Use concise prose and one simple user-flow diagram if space allows.

## Product and problem understanding

SuperProfile AI Storefront Generator helps Indian creators move from “I have an audience or skill” to a first, shareable storefront draft. The core problem is the blank-page barrier: early-stage creators may not know what to sell, how to price it for their audience, or how to describe an offer clearly. The product treats packaging and writing as the first hurdles to reduce.

The primary user is a mobile-first micro-creator who has expertise or a content niche but limited experience selling digital offers. A secondary user is an expert with a small audience who can explain their work in a sentence or two. The product assumes AI suggestions are a starting point that creators should be able to inspect and edit, not authoritative business advice.

The product generates profile copy and offer concepts, not the actual ebook/course deliverables. Publishing creates a shareable page, while payment processing and fulfillment are outside the current scope.

## Chosen experience and user flow

The implemented flow favors a guided start, editable suggestions, and a clear preview:

1. Enter an Instagram handle and/or a short creator description; select audience tier and language.
2. Generate a profile, three primary product concepts, and four additional ideas.
3. Edit the profile and offers, reorder products, promote ideas into the main lineup, and customize a product comparison table.
4. Preview the customer-facing storefront.
5. Sign in, publish to Supabase, and share the public `/<slug>` page.

`/api/generate` attempts public Instagram metadata only when no description is supplied. If it cannot retrieve usable information, it asks the creator for a description and preserves the flow. Drafts are held in browser state/session storage until publishing.

### Example of a design decision: drag-and-drop builder concept

I explored a more direct, block-based version of the second page: an offer library on the left, a canvas where creators drag offers into their storefront and fill in each offer’s name, price, and description one at a time, and a live storefront preview alongside it. This is captured in `drag-drop-storefront-concept.png` (with editable SVG source in `drag-drop-storefront-concept.svg`). The concept expresses a decision to make product setup tangible and incremental instead of presenting a blank form.

This image is a design exploration, **not the current implementation**. The current studio supports editing and native drag reordering/promotion of generated products, but it does not yet implement the mockup’s offer-block library and live three-column builder. Treat implementation of that concept as a possible next step, not a shipped feature.

### Alternative considered and rejected

An alternative was a split-screen onboarding experience with creator input and a live storefront canvas visible at the same time. I rejected it for the first-time flow because it adds simultaneous choices before the creator has a useful offer and becomes cramped on a phone. The chosen sequence first creates a concrete draft, then lets the creator edit and preview it. The drag-and-drop concept can make the editing step more direct without adding that complexity to initial onboarding.

## Key decisions and trade-offs

- **Guided generation before customization:** reduces the effort needed to get started, but AI suggestions may need creator correction.
- **Generate three primary offers plus four ideas:** gives a useful initial lineup and optional alternatives in one generation. Only primary offers are public; creators control what customers see.
- **Use INR prices and localized copy:** makes suggestions relevant to the intended Indian audience, while pricing remains indicative and editable.
- **Use best-effort Instagram metadata, not a dependency on scraping:** handle-only onboarding can be convenient, but platform restrictions make lookup unreliable. A description fallback protects completion.
- **Use schemas at boundaries:** Zod validates provider output, requests, and persisted storefront content. This adds contract maintenance but catches malformed or incomplete data before it reaches the UI or database.
- **Require sign-in to publish:** guests can draft and preview; authenticated ownership enables a creator dashboard. This adds friction at the moment of publishing but supports account-linked management.
- **Show a demo purchase state, not fake payment:** makes the customer journey previewable while keeping the absence of payments explicit.

## How the AI works

The server builds prompts from the creator’s description/profile context, audience tier, and selected language. It asks Sarvam (`sarvam-105b`) or Gemini (`gemini-4-hydrogen`) for JSON describing a creator profile and products. Provider choice is controlled by `AI_PROVIDER`; the integration applies a 12-second timeout, parses the response, validates it against Zod schemas, and retries once for generation flows configured to retry. Invalid input receives a friendly response; exhausted generation failures return a recoverable service error. A separate endpoint regenerates one product while considering existing titles.

The schema constrains product formats, prices to non-negative numbers, required fields, and 3–4 deliverables per product. The initial generation contract expects exactly three primary products and four bonus ideas. AI copy is editable and should not invent credentials or guarantee outcomes.

## What I did not build

I deliberately kept this focused on the storefront-drafting problem. I did not build payment processing, order management, product-file creation/hosting, fulfillment, a full theme editor, or automated access to private Instagram data. The checkout shown is a demo, and generated offers still need the creator to provide the real deliverable. These boundaries keep the prototype centered on time-to-first-storefront while making the remaining work visible.

## Success metrics to validate

These are proposed measures and initial hypotheses, not results:

- **Draft-to-publish rate:** share of creators who generate a draft and publish within the same session. Initial hypothesis: at least 30%; establish a baseline before treating this as a target.
- **Time to first publish:** median time from starting intake to successful publish. Initial hypothesis: under 5 minutes for users with a clear niche description.
- **Generation recovery rate:** share of failed/blocked Instagram lookups that proceed after the description fallback. Track separately from AI generation failures.
- **Offer edit rate:** share of generated product fields changed before publish; use as a quality signal, not an optimization goal by itself.
- **Mobile completion and error rate:** compare generation and publishing completion by viewport/device to find mobile-specific friction.

Instrument funnel events for intake started, generation requested/succeeded/failed, fallback shown/completed, product edited/reordered, preview opened, publish started/succeeded, and public page opened. Avoid collecting unnecessary profile text in analytics.

## Launch thought

Start with a small, creator-focused beta among Indian micro-creators in a few distinct niches (for example fitness, education, and cooking). Position it as “a first storefront draft in minutes,” not a complete commerce platform. Observe creators on mobile, especially the Instagram fallback, whether they trust/edit suggested pricing, and whether they understand that payments are not connected. Use these sessions to decide whether the next iteration should prioritize the drag-and-drop builder, stronger offer guidance, or checkout integration.

## What I would do with two more weeks

1. **Week 1 — Validate the workflow:** run moderated mobile sessions, instrument the funnel, fix the largest onboarding and publish blockers, and measure whether generated offers are understandable and editable. Test the block-library/canvas concept with creators before implementing it.
2. **Week 2 — Build the highest-value proven step:** if sessions show offer setup is the main friction, implement an accessible drag-and-drop offer library with one-at-a-time detail completion, reorder controls that also work without dragging, and a live customer preview. Otherwise, prioritize the observed bottleneck. Add regression coverage for generation validation, fallback, publishing, and mobile flows.

Do not add real payments in this timebox unless fulfillment, refund handling, and creator payout requirements are defined; first validate that creators can make and share a storefront they trust.
