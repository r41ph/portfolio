import { rest } from "msw";
import { server } from "../test-utils/node";
import { dashboardAction } from "./Dashboard-action";

const ADD_PROJECT_URL = "http://localhost:3000/data/add/project";

function submitProject() {
  // Encoded string + explicit header: jsdom's FormData/URLSearchParams
  // aren't recognised as bodies by Node's Request.
  const body = new URLSearchParams({
    source: "add-project-form",
    projectType: "lab",
    name: "Test lab",
  }).toString();
  const request = new Request("http://localhost/dashboard", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return dashboardAction({ request, params: {} }) as Promise<unknown>;
}

describe("dashboardAction", () => {
  test("posts the project with credentials", async () => {
    let credentials: string | undefined;
    let body: Record<string, unknown> = {};
    server.use(
      rest.post(ADD_PROJECT_URL, async (req, res, ctx) => {
        credentials = req.credentials;
        body = await req.json();
        return res(ctx.status(200), ctx.json({}));
      }),
    );

    await expect(submitProject()).resolves.toEqual({
      valid: true,
      errors: [],
    });
    expect(credentials).toBe("include");
    expect(body).toMatchObject({ projectType: "lab", name: "Test lab" });
    expect(body).not.toHaveProperty("withCredentials");
  });

  test("returns the field errors array from a 400 response", async () => {
    const errors = [{ field: "name", error: "Invalid value" }];
    server.use(
      rest.post(ADD_PROJECT_URL, (_req, res, ctx) =>
        res(ctx.status(400), ctx.json({ error: "Invalid project", errors })),
      ),
    );

    await expect(submitProject()).resolves.toEqual({ valid: false, errors });
  });

  test("returns a server error message on a 500 response", async () => {
    server.use(
      rest.post(ADD_PROJECT_URL, (_req, res, ctx) =>
        res(ctx.status(500), ctx.json({ error: "Internal server error" })),
      ),
    );

    await expect(submitProject()).resolves.toEqual({
      valid: false,
      errors: [],
      message: "Server error",
    });
  });
});
