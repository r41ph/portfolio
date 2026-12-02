import { rest } from "msw";

export const handlers = [
  // Backend Unsplash proxy (the browser never calls api.unsplash.com).
  rest.get("/data/images/random", (_req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        src: "testSrc",
        author: { name: "testAuthorName", url: "testAuthorUrl" },
        unsplashUrl: "https://unsplash.com/?utm_source=test",
      }),
    );
  }),
  rest.get("data/works", (_req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        works: [
          {
            name: "Mock project",
            stack: ["HTML", "CSS", "JAVASCRIPT"],
            company: "Syrox",
            image: "/images/works/green-sheep-thumbnail.jpg",
            description: "Mock description",
          },
        ],
      }),
    );
  }),
  rest.get("data/labs", (_req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        labs: [
          {
            name: "Mock Lab",
            stack: ["HTML", "CSS", "JAVASCRIPT"],
            company: "Syrox",
            image: "/images/works/green-sheep-thumbnail.jpg",
            description: "Mock description",
          },
        ],
      }),
    );
  }),
  rest.post("/data/add/form/option", (_req, res, ctx) => {
    return res(ctx.status(200));
  }),
  rest.post("/data/delete/form/option", (_req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json([
        { value: "option2", label: "Option 2" },
        { value: "option3", label: "Option 3" },
      ]),
    );
  }),
  rest.all("*", (req, res, ctx) => {
    console.error(`Please add request handler for ${req.url.toString()}`);
    return res(
      ctx.status(500),
      ctx.json({ error: "You must add request handler." }),
    );
  }),
];
