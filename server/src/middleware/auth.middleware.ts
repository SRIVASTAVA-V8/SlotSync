
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface AccessTokenPayload {
  userId: string;
  role: 'user' | 'admin';
}

const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // 1. Read the Authorization header.
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Authentication token is missing',
      });
    }

    // 2. Extract the token.
    const token = authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        message: 'Invalid authorization header',
      });
    }

    // 3. Get JWT secret.
    const jwtSecret = process.env.JWT_ACCESS_SECRET;

    if (!jwtSecret) {
      throw new Error('JWT_ACCESS_SECRET is not configured');
    }

    // 4. Verify the token.
    const decoded = jwt.verify(token, jwtSecret);

    // 5. Validate the decoded payload.
    if (
      typeof decoded === 'string' ||
      typeof decoded.userId !== 'string' ||
      (decoded.role !== 'user' && decoded.role !== 'admin')
    ) {
      return res.status(401).json({
        message: 'Invalid access token',
      });
    }

    // 6. Attach authenticated user information to request.
    req.user = {
      userId: decoded.userId,
      role: decoded.role,
    };

    // 7. Continue to the next middleware/controller.
    next();

  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({
        message: 'Access token has expired',
      });
    }

    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({
        message: 'Invalid access token',
      });
    }

    next(error);
  }
};

export default authMiddleware;
