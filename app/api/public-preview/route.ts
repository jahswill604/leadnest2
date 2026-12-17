import { NextResponse } from "next/server";
import { getPublicPreviews } from "@/lib/public-preview-data";

// Feature 136: public, read only. GET only (Next answers 405 to other methods). Query values are ignored.
// At most 3 cards with the fields in PreviewCard: no contact, name, link, post text or id.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const leads = await getPublicPreviews();
    return NextResponse.json({ leads }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60" } });
  } catch (e) {
    console.error("public preview failed", e);
    return NextResponse.json({ error: "Previews are not available right now." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
