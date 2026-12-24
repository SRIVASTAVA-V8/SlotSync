
import type { Request, Response, NextFunction } from 'express';

const requireRole = (allowedRole: 'admin' | 'user') => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    // Authentication middleware should run first.
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    // Check whether the authenticated user has permission.
    if (req.user.role !== allowedRole) {
      return res.status(403).json({
        message: 'You do not have permission to perform this action',
      });
    }

    next();
  };
};

export default requireRole;
