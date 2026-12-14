import "server-only";
import { createHmac } from "node:crypto";
import { env } from "@/lib/env";

export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}

export function requestFingerprint(request: Request) {
  const production = process.env.NODE_ENV === "production";
  const key = env.RATE_LIMIT_HMAC_KEY;

  if (production && !key) {
    throw new Error("RATE_LIMIT_HMAC_KEY is required in production");
  }

  // Vercel overwrites this header at its edge to prevent client IP spoofing.
  // Other production hosts must provide an equivalent trusted proxy contract.
  const clientAddress = process.env.VERCEL === "1"
    ? request.headers.get("x-vercel-forwarded-for")
    : production
      ? null
      : request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();

  if (production && !clientAddress) {
    throw new Error("A trusted deployment client address is required");
  }

  return createHmac("sha256", key ?? "development-only-rate-limit-key")
    .update(clientAddress ?? "local-development")
    .digest("hex");
}
