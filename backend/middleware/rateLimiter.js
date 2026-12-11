/**
 * Lightweight in-memory sliding window rate limiter for Express routes.
 */
const createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 300, message = 'Too many requests, please try again later.' } = {}) => {
  const hits = new Map();

  // Periodically prune expired keys so memory stays bounded
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) {
        hits.delete(key);
      }
    }
  }, Math.min(windowMs, 5 * 60 * 1000));

  if (typeof cleanupInterval.unref === 'function') {
    cleanupInterval.unref();
  }

  return (req, res, next) => {
    const key = `${req.user?.id || req.ip}:${req.baseUrl || ''}`;
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfter = Math.ceil((record.resetAt - now) / 1000);
      res.set('Retry-After', String(Math.max(1, retryAfter)));
      return res.status(429).json({ success: false, message });
    }

    record.count += 1;
    return next();
  };
};

module.exports = { createRateLimiter };
