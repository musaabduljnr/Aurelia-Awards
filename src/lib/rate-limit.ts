import { AppError } from "@/lib/errors";

export class RateLimitError extends AppError {
  constructor(message = "Too many attempts. Please wait and try again.") {
    super(message, 429, "RATE_LIMIT_EXCEEDED");
  }
}

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): void {
  const now = Date.now();
  const entry = buckets.get(key) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((t) => now - t < windowMs);

  if (recent.length >= maxRequests) {
    buckets.set(key, { timestamps: recent });
    throw new RateLimitError();
  }

  recent.push(now);
  buckets.set(key, { timestamps: recent });
}

export function resetRateLimitForTest(key?: string): void {
  if (key) {
    buckets.delete(key);
  } else {
    buckets.clear();
  }
}
