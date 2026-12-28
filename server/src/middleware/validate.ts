
import type { Request, Response, NextFunction } from 'express';
import type { ZodSchema } from 'zod';
type RequestSource = 'body' | 'query' | 'params';

const validate = (schema: ZodSchema, source : RequestSource ='body') => {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    }

    if (source === 'body') {
      req.body = result.data;
    } else if (source === 'params') {
      req.params = result.data as Request['params'];
    }
    next();
  };
};

export default validate;
