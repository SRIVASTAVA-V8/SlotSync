
import type {
  Request,
  Response,
  NextFunction,
} from 'express';

const errorMiddleware = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  return res.status(500).json({
    message: 'Internal server error',
  });
};

export default errorMiddleware;
