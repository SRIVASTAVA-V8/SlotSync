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
app.use(errorMiddleware);

export default app;