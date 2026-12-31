import express from 'express';
import cors from 'cors';
import authRoutes from './modules/auth/auth.routes.js';
import cookieParser from 'cookie-parser';
import authMiddleware from './middleware/auth.middleware.js';
import requireRole from './middleware/role.middleware.js';
import errorMiddleware from './middleware/error.middleware.js';
import serviceRoutes from './modules/services/services.routes.js';
import slotRoutes from './modules/slots/slots.routes.js';
import bookingRoutes from './modules/bookings/bookings.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';


import redis from './config/redis.js';


const app = express();
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/slots', slotRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);


app.get('/api/redis-health', async (_req, res) => {
  try {
    await redis.set('slotsync:health', 'connected', {
      ex: 30,
    });

    const result = await redis.get('slotsync:health');

    return res.status(200).json({
      redis: result === 'connected' ? 'connected' : 'error',
    });
  } catch (error) {
    console.error(error);

    return res.status(503).json({
      redis: 'disconnected',
    });
  }
});
app.use(errorMiddleware);

export default app;