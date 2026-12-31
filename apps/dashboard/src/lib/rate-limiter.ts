/**
 * Rate Limiter Service for Bina Project Dashboard
 * Prevents abuse of deploy hooks and API endpoints
 */

interface RateLimitRecord {
  timestamp: number;
  attempts: number;
  lastAttempt: number;
  blockedUntil?: number;
}

// In-memory rate limit store (for production, use Redis or database)
const rateLimitStore = new Map<string, RateLimitRecord>();

interface RateLimitConfig {
  windowMs: number;      // Time window in milliseconds
  maxAttempts: number;   // Maximum attempts per window
  blockDuration: number; // Block duration if exceeded (ms)
}

const DEFAULT_CONFIG: Readonly<RateLimitConfig> = {
  windowMs: 60 * 60 * 1000,     // 1 hour
  maxAttempts: 10,              // Max 10 requests per hour
  blockDuration: 15 * 60 * 1000, // 15 min block
};

export class RateLimiter {
  private config: RateLimitConfig;
  
  constructor(config: Partial<RateLimitConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Check if request should be allowed
   */
  async isAllowed(identifier: string): Promise<{ 
    allowed: boolean; 
    remainingAttempts: number; 
    resetTime?: number;
    blockedUntil?: number;
  }> {
    // In development mode (localhost), bypass rate limiting completely to allow testing
    if (import.meta.env.DEV) {
      return { allowed: true, remainingAttempts: this.config.maxAttempts };
    }

    const now = Date.now();
    const record = rateLimitStore.get(identifier);

    // Only enforce lockout when blockedUntil was explicitly triggered by exceeding maxAttempts
    if (record?.blockedUntil && now < record.blockedUntil) {
      return {
        allowed: false,
        remainingAttempts: 0,
        resetTime: record.blockedUntil,
        blockedUntil: record.blockedUntil,
      };
    }

    // Start a fresh window if no record exists, window expired, or lockout has elapsed
    if (
      !record ||
      now - record.timestamp > this.config.windowMs ||
      (record.blockedUntil && now >= record.blockedUntil)
    ) {
      rateLimitStore.set(identifier, {
        timestamp: now,
        attempts: 1,
        lastAttempt: now,
      });
      return {
        allowed: true,
        remainingAttempts: Math.max(0, this.config.maxAttempts - 1),
        resetTime: now + this.config.windowMs,
      };
    }

    if (record.attempts >= this.config.maxAttempts) {
      const blockedUntil = now + this.config.blockDuration;
      rateLimitStore.set(identifier, {
        ...record,
        lastAttempt: now,
        blockedUntil,
      });
      return {
        allowed: false,
        remainingAttempts: 0,
        resetTime: blockedUntil,
        blockedUntil,
      };
    }

    record.attempts += 1;
    record.lastAttempt = now;
    rateLimitStore.set(identifier, record);

    return {
      allowed: true,
      remainingAttempts: this.config.maxAttempts - record.attempts,
      resetTime: record.timestamp + this.config.windowMs,
    };
  }

  /**
   * Reset rate limit for specific identifier
   */
  reset(identifier: string): void {
    rateLimitStore.delete(identifier);
  }

  /**
   * Get current rate limit status
   */
  getStatus(identifier: string): { 
    attempts: number;
    maxAttempts: number;
    remainingAttempts: number;
    windowEndsAt: number;
    isBlocked: boolean;
    blockEndsAt?: number;
  } {
    const now = Date.now();
    if (import.meta.env.DEV) {
      return {
        attempts: 0,
        maxAttempts: this.config.maxAttempts,
        remainingAttempts: this.config.maxAttempts,
        windowEndsAt: now + this.config.windowMs,
        isBlocked: false,
      };
    }

    const record = rateLimitStore.get(identifier);

    if (
      !record ||
      (record.blockedUntil && now >= record.blockedUntil) ||
      (!record.blockedUntil && now - record.timestamp > this.config.windowMs)
    ) {
      return {
        attempts: 0,
        maxAttempts: this.config.maxAttempts,
        remainingAttempts: this.config.maxAttempts,
        windowEndsAt: now + this.config.windowMs,
        isBlocked: false,
      };
    }

    const isBlocked = Boolean(record.blockedUntil && now < record.blockedUntil);
    
    return {
      attempts: record.attempts,
      maxAttempts: this.config.maxAttempts,
      remainingAttempts: isBlocked ? 0 : Math.max(0, this.config.maxAttempts - record.attempts),
      windowEndsAt: record.timestamp + this.config.windowMs,
      isBlocked,
      blockEndsAt: isBlocked ? record.blockedUntil : undefined,
    };
  }
}

// Singleton instance
export const deployRateLimiter = new RateLimiter({
  windowMs: 60 * 60 * 1000,    // 1 hour
  maxAttempts: 60,             // 60 deploys per hour
  blockDuration: 2 * 60 * 1000, // 2 min lockout (was 15 min)
});

export const apiRateLimiter = new RateLimiter({
  windowMs: 60 * 1000,         // 1 minute
  maxAttempts: 30,             // 30 requests per minute
  blockDuration: 5 * 60 * 1000, // 5 min lockout
});
