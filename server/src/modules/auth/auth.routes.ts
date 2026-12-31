
import { Router } from 'express';

import { register, login, refresh, getMe, logout } from './auth.controller.js';
import { registerSchema, loginSchema } from './auth.schema.js';
import validate from '../../middleware/validate.js';
import authMiddleware from '../../middleware/auth.middleware.js';
import rateLimit from '../../middleware/rateLimit.middleware.js';
const router = Router();

const loginRateLimiter = rateLimit({
  limit: 5,
  windowSeconds: 60,
  keyGenerator: (req) => {
    return req.ip ? `login:${req.ip}` : undefined;
  },
});

router.post('/register', validate(registerSchema), register);
router.post('/login', loginRateLimiter, validate(loginSchema), login);
router.post('/refresh', refresh);
router.get('/me', authMiddleware, getMe);
router.post('/logout', authMiddleware, logout);
export default router;
