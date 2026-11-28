import { randomBytes } from "node:crypto";
import { storefrontDataSchema } from "@/lib/schema";
import {
  createAuthenticatedSupabaseClient,
  supabase,
} from "@/lib/supabase";

function createSlug(displayName: string): string {
  const name = displayName
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${name || "creator"}-${randomBytes(2).toString("hex")}`;
}

export async function POST(request: Request) {
  const accessToken = /^Bearer\s+(.+)$/i.exec(
    request.headers.get("authorization") ?? "",
  )?.[1];

  if (!accessToken) {
    return Response.json(
      { error: "Sign in or create an account before publishing." },
      { status: 401 },
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(accessToken);

  if (authError || !user) {
    return Response.json(
      { error: "Your session has expired. Sign in again to publish." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please send valid JSON." }, { status: 400 });
  }

  const parsed = storefrontDataSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Please provide valid storefront details and products." },
      { status: 400 },
    );
  }

  const slug = createSlug(parsed.data.creator_profile.display_name);
  const userSupabase = createAuthenticatedSupabaseClient(accessToken);
  const { error } = await userSupabase
    .from("storefronts")
    .insert({
      slug,
      owner_id: user.id,
      content: parsed.data,
    });

  if (error) {
    console.error("Failed to publish storefront:", error.code);
    return Response.json(
      { error: "We couldn't publish your storefront. Please try again." },
      { status: 500 },
    );
  }

  const url = new URL(`/${slug}`, request.url).toString();
  return Response.json({ slug, url }, { status: 201 });
}
