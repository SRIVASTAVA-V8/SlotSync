
import type { Request, Response, NextFunction } from 'express';

import {
  registerUser,
  loginUser,
  refreshAccessToken,
  getCurrentUser,
  logoutUser
} from './auth.service.js';

// Register controller
export const register = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await registerUser(req.body);

    return res.status(201).json({
      message: 'Registration successful',
      user,
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'Email is already registered',
      });
    }

    if (error.message === 'Email is already registered') {
      return res.status(409).json({
        message: error.message,
      });
    }

    next(error);
  }
};

// Login controller
export const login = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { accessToken, refreshToken, user } =
      await loginUser(req.body);

      const isProduction = process.env.NODE_ENV === 'production';
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
       sameSite: isProduction ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth',
    });

    return res.status(200).json({
      message: 'Login successful',
      accessToken,
      user,
    });
  } catch (error: any) {
    if (error.message === 'Invalid email or password') {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    next(error);
  }
};

export const refresh = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        message: 'Refresh token is missing',
      });
    }

    const result = await refreshAccessToken(refreshToken);

    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth',
    });

    return res.status(200).json({
      message: 'Token refreshed successfully',
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'Invalid or expired refresh token'
    ) {
      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite:
          process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        path: '/api/auth',
      });

      return res.status(401).json({
        message: 'Invalid or expired refresh token',
      });
    }

    next(error);
  }
};

export const getMe = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    const user = await getCurrentUser(req.user.userId);

    return res.status(200).json({
      message: 'User fetched successfully',
      user,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === 'User not found'
    ) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    next(error);
  }
};

export const logout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    await logoutUser(req.user.userId);

    const isProduction = process.env.NODE_ENV === 'production';

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'none' : 'lax',
      path: '/api/auth',
    });

    return res.status(200).json({
      message: 'Logout successful',
    });
  } catch (error) {
    next(error);
  }
};



