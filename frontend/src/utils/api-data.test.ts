import { rest } from "msw";
import { server } from "../test-utils/node";
import { addFormOption, deleteFormOption } from "./api-data";

const API = "http://localhost:3000";

describe.each([
  ["addFormOption", addFormOption, "/data/add/form/option"],
  ["deleteFormOption", deleteFormOption, "/data/delete/form/option"],
] as const)("%s", (_name, call, path) => {
  test("sends only { option } in the body, with credentials", async () => {
    let body: unknown;
    let credentials: string | undefined;
    server.use(
      rest.post(`${API}${path}`, async (req, res, ctx) => {
        body = await req.json();
        credentials = req.credentials;
        return res(ctx.status(200), ctx.json({}));
      }),
    );

    await call({ type: "stack", value: "Svelte" });

    expect(body).toEqual({ option: { type: "stack", value: "Svelte" } });
    expect(credentials).toBe("include");
  });
});
