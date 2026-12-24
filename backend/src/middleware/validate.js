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

    if (source === 'query') {
      // Express defines req.query as a getter on the request prototype, so a
      // plain assignment throws in strict mode. Shadow it with the parsed value.
      Object.defineProperty(req, 'query', {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } else {
      req[source] = result.data;
    }
    return next();
  };
}

export default validate;
