import { rest } from "msw";
import { server } from "../../test-utils/node";
import { loginAction } from "./Login-action";

const LOGIN_URL = "http://localhost:3000/auth/login";

function submitLogin(username = "ralph", password = "secret") {
  // Encoded string + explicit header: jsdom's FormData/URLSearchParams
  // aren't recognised as bodies by Node's Request.
  const body = new URLSearchParams({ username, password }).toString();
  const request = new Request("http://localhost/login", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return loginAction({ request, params: {} }) as Promise<unknown>;
}

beforeEach(() => {
  sessionStorage.clear();
  document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
});

describe("loginAction", () => {
  test("redirects to the dashboard on success, without writing a JS cookie", async () => {
    let credentials: string | undefined;
    server.use(
      rest.post(LOGIN_URL, (req, res, ctx) => {
        credentials = req.credentials;
        return res(ctx.status(200), ctx.json({ username: "ralph" }));
      }),
    );

    const result = (await submitLogin()) as Response;

    expect(result.status).toBe(302);
    expect(result.headers.get("Location")).toBe("/dashboard");
    expect(credentials).toBe("include");
    expect(sessionStorage.getItem("username")).toBe("ralph");
    expect(document.cookie).not.toMatch(/token=/);
  });

  test.each([
    [200, "Invalid username or password"],
    [401, "Invalid username or password"],
    [400, "Invalid request"],
    [429, "Too many login attempts. Try again later."],
  ])(
    "returns the server error message on a %i response",
    async (status, error) => {
      server.use(
        rest.post(LOGIN_URL, (_req, res, ctx) =>
          res(ctx.status(status), ctx.json({ error })),
        ),
      );

      await expect(submitLogin()).resolves.toBe(error);
      expect(sessionStorage.getItem("username")).toBeNull();
    },
  );

  test("returns a generic message when the server is unreachable", async () => {
    server.use(rest.post(LOGIN_URL, (_req, res) => res.networkError("down")));

    await expect(submitLogin()).resolves.toBe(
      "Something went wrong. Please try again.",
    );
  });
});
