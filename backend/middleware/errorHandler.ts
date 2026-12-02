import type { ErrorRequestHandler, RequestHandler } from "express";

/** Throw (or pass to next) to send a specific 4xx status and message. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/**
 * Wraps an async route handler so a rejected promise reaches the error
 * handler. Express 4 ignores rejections; drop this after the Express 5 upgrade.
 */
export function asyncHandler(handler: RequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};

/**
 * Last middleware: every error becomes `{ error: string }` with a proper
 * status. 4xx messages are safe to show; 5xx details are only logged.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  // Errors from express.json() and similar middleware carry a 4xx status.
  const status: unknown = (err as { status?: unknown })?.status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    res.status(status).json({ error: "Bad request" });
    return;
  }

  console.error(`[${req.method} ${req.originalUrl}]`, err);
  res.status(500).json({ error: "Internal server error" });
};
