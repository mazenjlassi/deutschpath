import { AppError } from '../utils/AppError.js';

export function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(
        new AppError(400, 'Please check the submitted data', {
          code: 'VALIDATION_ERROR',
          details,
        }),
      );
    }

    req[source] = result.data;
    return next();
  };
}

export default validate;
