import { rest } from "msw";
import { server } from "../../test-utils/node";
import { waitFor } from "@testing-library/react";
import { renderWithWrappers, screen } from "../../test-utils/utils";
import { NotFound } from "./NotFound";
import { describe, expect, test } from "vitest";

describe("NoMatch", () => {
  test("renders the loading message", () => {
    renderWithWrappers(<NotFound />);
    const message = screen.getByText(/loading/i);
    expect(message).toBeInTheDocument();
  });

  test("renders the 'Not Found' heading", async () => {
    renderWithWrappers(<NotFound />);
    const heading = await screen.findByRole("heading", { name: /not found/i });
    expect(heading).toBeInTheDocument();
  });

  test("renders the 'page not found' message", async () => {
    renderWithWrappers(<NotFound />);
    const message = await screen.findByText(
      /The page you are looking for does not exist./i,
    );
    expect(message).toBeInTheDocument();
  });

  test("renders an image with an author credit", async () => {
    renderWithWrappers(<NotFound />);
    const image = await screen.findByAltText(/404/i);
    expect(image).toBeInTheDocument();

    const authorLink = screen.getByText(/testAuthorName/i);
    expect(authorLink).toBeInTheDocument();
    expect(authorLink).toHaveAttribute(
      "href",
      expect.stringContaining("testAuthorUrl"),
    );
    expect(screen.getByRole("link", { name: "Unsplash" })).toHaveAttribute(
      "href",
      "https://unsplash.com/?utm_source=test",
    );
  });

  test("fetches the image through the backend proxy, never Unsplash directly", async () => {
    let request: { url: string; auth: string | null } | undefined;
    server.use(
      rest.get("/data/images/random", (req, res, ctx) => {
        request = {
          url: req.url.toString(),
          auth: req.headers.get("authorization"),
        };
        return res(
          ctx.json({
            src: "proxied.jpg",
            author: { name: "A", url: "https://a" },
            unsplashUrl: "https://unsplash.com/",
          }),
        );
      }),
    );

    renderWithWrappers(<NotFound />);
    await screen.findByAltText(/404/i);

    expect(request?.url).toContain("query=404");
    expect(request?.url).toContain("orientation=landscape");
    expect(request?.auth).toBeNull();
  });

  test("shows the page without an image when the image service is unavailable", async () => {
    server.use(
      rest.get("/data/images/random", (_req, res, ctx) =>
        res(ctx.status(503), ctx.json({ error: "Image service unavailable" })),
      ),
    );

    renderWithWrappers(<NotFound />);

    // Test QueryClient has retry: false, so the error settles immediately.
    await waitFor(() =>
      expect(screen.queryByText(/loading/i)).not.toBeInTheDocument(),
    );
    expect(
      screen.getByText(/The page you are looking for does not exist./i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.queryByText(/photo by/i)).not.toBeInTheDocument();
  });
});
