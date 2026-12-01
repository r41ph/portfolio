import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { IMAGE_LIMIT } from "./imageRoutes";

const KEY = "test-unsplash-key";

const unsplashPayload = [
  {
    urls: { small: "https://images.unsplash.com/photo-1?w=400" },
    user: {
      name: "Jane Doe",
      links: { html: "https://unsplash.com/@jane" }
    }
  }
];

// A Response body can only be read once, so build a fresh one per call.
function mockUnsplash(makeResponse: () => Response) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(() => Promise.resolve(makeResponse()));
}

function okResponse() {
  return new Response(JSON.stringify(unsplashPayload), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
}

beforeEach(() => {
  process.env.UNSPLASH_ACCESS_KEY = KEY;
});

afterEach(() => {
  delete process.env.UNSPLASH_ACCESS_KEY;
  vi.restoreAllMocks();
});

describe("GET /data/images/random", () => {
  test("proxies Unsplash with the server-side key and returns only what the page needs", async () => {
    const fetchSpy = mockUnsplash(okResponse);

    const res = await request(createApp())
      .get("/data/images/random")
      .query({ query: "404 page", orientation: "landscape" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      src: "https://images.unsplash.com/photo-1?w=400",
      author: {
        name: "Jane Doe",
        url: "https://unsplash.com/@jane?utm_source=ralph_es_portfolio&utm_medium=referral"
      },
      unsplashUrl:
        "https://unsplash.com/?utm_source=ralph_es_portfolio&utm_medium=referral"
    });
    expect(res.text).not.toContain(KEY);

    const [url, init] = fetchSpy.mock.calls[0];
    const target = new URL(String(url));
    expect(target.origin + target.pathname).toBe(
      "https://api.unsplash.com/photos/random"
    );
    expect(target.searchParams.get("query")).toBe("404 page");
    expect(target.searchParams.get("orientation")).toBe("landscape");
    expect(target.searchParams.get("count")).toBe("1");
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      `Client-ID ${KEY}`
    );
  });

  test("serves repeated requests from cache", async () => {
    const fetchSpy = mockUnsplash(okResponse);
    const app = createApp();

    await request(app).get("/data/images/random").query({ query: "cats" });
    const second = await request(app)
      .get("/data/images/random")
      .query({ query: "cats" });

    expect(second.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  test("returns 503 without calling Unsplash when no key is configured", async () => {
    delete process.env.UNSPLASH_ACCESS_KEY;
    const fetchSpy = mockUnsplash(okResponse);

    const res = await request(createApp())
      .get("/data/images/random")
      .query({ query: "404" });

    expect(res.status).toBe(503);
    expect(res.body).toEqual({ error: "Image service unavailable" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test.each([
    ["missing query", {}],
    ["empty query", { query: " " }],
    ["long query", { query: "x".repeat(51) }],
    ["unknown orientation", { query: "404", orientation: "diagonal" }],
    ["array query", { query: ["a", "b"] }]
  ])("rejects %s with 400", async (_label, query) => {
    const fetchSpy = mockUnsplash(okResponse);

    const res = await request(createApp())
      .get("/data/images/random")
      .query(query);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: "Invalid image request" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("returns a generic 502 when Unsplash fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockUnsplash(
      () => new Response("rate limited by upstream", { status: 403 })
    );

    const res = await request(createApp())
      .get("/data/images/random")
      .query({ query: "404" });

    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: "Image service unavailable" });
  });

  test(`rate-limits to ${IMAGE_LIMIT} requests per window`, async () => {
    mockUnsplash(okResponse);
    const app = createApp();

    for (let i = 0; i < IMAGE_LIMIT; i++) {
      const res = await request(app)
        .get("/data/images/random")
        .query({ query: `q${i}` });
      expect(res.status).toBe(200);
    }
    const blocked = await request(app)
      .get("/data/images/random")
      .query({ query: "one-more" });

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({ error: "Too many requests" });
  });
});
