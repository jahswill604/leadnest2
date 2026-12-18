import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";

// The homepage links every lead here. This remembers WHICH lead the person clicked, so after they log in (or sign up and finish
// onboarding) they land on that exact lead and not on the general dashboard.
// Logged in: clear the memory and open the lead. Logged out: remember the lead, then send them to log in.

export const dynamic = "force-dynamic";

const COOKIE = "ln_next";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Only plain lead ids are accepted, so this can never be used to send someone to another site.
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return NextResponse.redirect(new URL("/", req.url));

  const target = `/dashboard/lead/${id}`;
  const { userId } = await auth();

  if (userId) {
    const res = NextResponse.redirect(new URL(target, req.url));
    res.cookies.delete(COOKIE);
    return res;
  }

  const res = NextResponse.redirect(new URL(`/sign-in?redirect_url=${encodeURIComponent(target)}`, req.url));
  res.cookies.set(COOKIE, id, { path: "/", maxAge: 60 * 60 * 24, httpOnly: true, sameSite: "lax", secure: true });
  return res;
}
