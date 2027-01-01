/** Fixed-window limiter. Each question costs money, so a single visitor cannot send them without end. */
export class RateLimiter {
  private readonly windows = new Map<string, { startedAt: number; count: number }>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  tryAcquire(key: string): boolean {
    const time = this.now();
    for (const [other, { startedAt }] of this.windows) if (time - startedAt >= this.windowMs) this.windows.delete(other);
    const current = this.windows.get(key);
    if (!current) {
      this.windows.set(key, { startedAt: time, count: 1 });
      return true;
    }
    if (current.count >= this.limit) return false;
    current.count += 1;
    return true;
  }
}
