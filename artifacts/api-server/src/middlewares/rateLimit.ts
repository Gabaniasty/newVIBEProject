import type { Request, Response, NextFunction } from "express";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 30_000;
const LIMIT = 10;

export function rateLimitWrites(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    next();
    return;
  }
  const key = req.user.id;
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > LIMIT) {
    res.status(429).json({
      error: "Too many requests, slow down",
      retryAfter: Math.ceil((bucket.resetAt - now) / 1000),
    });
    return;
  }
  next();
}
