
import type {
  Request,
  Response,
  NextFunction,
} from 'express';

import redis from '../config/redis.js';

interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
  keyGenerator: (req: Request) => string | undefined;
}

const rateLimit = ({
  limit,
  windowSeconds,
  keyGenerator,
}: RateLimitOptions) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const identifier = keyGenerator(req);

      if (!identifier) {
        return res.status(401).json({
          message: 'Unable to identify the requester',
          code: 'RATE_LIMIT_IDENTIFIER_MISSING',
        });
      }

      const key = `rl:${identifier}`;

      // Increment the request counter.
      const count = await redis.incr(key);

      // Start the expiry window on the first request.
      if (count === 1) {
        await redis.expire(key, windowSeconds);
      }

      // Reject requests exceeding the limit.
      if (count > limit) {
        const remainingTTL = await redis.ttl(key);

        const retryAfter =
          remainingTTL > 0 ? remainingTTL : windowSeconds;

        res.setHeader('Retry-After', retryAfter);

        return res.status(429).json({
          message: 'Too many requests. Please try again later.',
          code: 'RATE_LIMIT_EXCEEDED',
        });
      }

      next();
    } catch (error) {
      // Redis failure: fail closed to protect the endpoint.
      console.error('Rate limiter error:', error);

      return res.status(503).json({
        message: 'Request protection service temporarily unavailable',
        code: 'RATE_LIMIT_SERVICE_UNAVAILABLE',
      });
    }
  };
};

export default rateLimit;
