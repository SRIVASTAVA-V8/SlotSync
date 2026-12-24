
import { Router } from 'express';

import { register, login, refresh, getMe, logout } from './auth.controller.js';
import { registerSchema, loginSchema } from './auth.schema.js';
import validate from '../../middleware/validate.js';
import authMiddleware from '../../middleware/auth.middleware.js';
const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.get('/me', authMiddleware, getMe);
router.post('/logout', authMiddleware, logout);
export default router;
