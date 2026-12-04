import express from "express";
import { query, matchedData, validationResult } from "express-validator";
import { rateLimit } from "express-rate-limit";
import { asyncHandler, HttpError } from "../middleware/errorHandler.js";
import { optionalEnv } from "../utils/env.js";

/**
 * Server-side proxy for Unsplash so the access key never ships in client JS.
 * Public (used on the 404 page), so it's protected by a rate limit and a
 * short cache instead of auth. Without UNSPLASH_ACCESS_KEY it returns 503 and
 * the page simply shows no image.
 */

export const IMAGE_LIMIT = 30;
const IMAGE_WINDOW_MS = 15 * 60 * 1000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 100;
const UPSTREAM_TIMEOUT_MS = 5000;
const ORIENTATIONS = ["landscape", "portrait", "squarish"] as const;
// Unsplash API guidelines: attribution links must carry these UTM params.
const UTM = { utm_source: "ralph_es_portfolio", utm_medium: "referral" };

export type ProxiedImage = {
  src: string;
  author: { name: string; url: string };
  unsplashUrl: string;
};

function withUtm(link: string): string {
  const url = new URL(link);
  for (const [key, value] of Object.entries(UTM)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

/** Picks the fields we need, checking types; anything unexpected is a 502. */
function toProxiedImage(payload: unknown): ProxiedImage {
  const photo = Array.isArray(payload) ? payload[0] : undefined;
  const src: unknown = photo?.urls?.small;
  const name: unknown = photo?.user?.name;
  const profile: unknown = photo?.user?.links?.html;
  if (
    typeof src !== "string" ||
    typeof name !== "string" ||
    typeof profile !== "string"
  ) {
    throw new Error("Unexpected Unsplash response shape");
  }
  return {
    src,
    author: { name, url: withUtm(profile) },
    unsplashUrl: withUtm("https://unsplash.com/")
  };
}

const validateImageQuery = [
  query("query").isString().trim().isLength({ min: 1, max: 50 }),
  query("orientation").optional().isIn(ORIENTATIONS)
];

export function createImageRouter() {
  const router = express.Router();
  const cache = new Map<string, { image: ProxiedImage; expires: number }>();

  router.use(
    rateLimit({
      windowMs: IMAGE_WINDOW_MS,
      limit: IMAGE_LIMIT,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      message: { error: "Too many requests" }
    })
  );

  router.get(
    "/random",
    validateImageQuery,
    asyncHandler(async (req, res) => {
      if (!validationResult(req).isEmpty()) {
        throw new HttpError(400, "Invalid image request");
      }
      const key = optionalEnv("UNSPLASH_ACCESS_KEY");
      if (!key) {
        throw new HttpError(503, "Image service unavailable");
      }

      const { query: q, orientation } = matchedData(req) as {
        query: string;
        orientation?: (typeof ORIENTATIONS)[number];
      };
      const cacheKey = `${q}|${orientation ?? ""}`;
      const cached = cache.get(cacheKey);
      if (cached && cached.expires > Date.now()) {
        res.json(cached.image);
        return;
      }

      const url = new URL("https://api.unsplash.com/photos/random");
      url.searchParams.set("query", q);
      url.searchParams.set("count", "1");
      if (orientation) url.searchParams.set("orientation", orientation);

      let image: ProxiedImage;
      try {
        const upstream = await fetch(url, {
          headers: {
            Authorization: `Client-ID ${key}`,
            "Accept-Version": "v1"
          },
          signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)
        });
        if (!upstream.ok) {
          throw new Error(`Unsplash responded ${upstream.status}`);
        }
        image = toProxiedImage(await upstream.json());
      } catch (error) {
        console.error("Unsplash proxy failed", error);
        throw new HttpError(502, "Image service unavailable");
      }

      if (cache.size >= CACHE_MAX_ENTRIES) {
        // Map keeps insertion order: drop the oldest entry.
        cache.delete(cache.keys().next().value as string);
      }
      cache.set(cacheKey, { image, expires: Date.now() + CACHE_TTL_MS });
      res.set("Cache-Control", "public, max-age=600");
      res.json(image);
    })
  );

  return router;
}
