export class AppError extends Error {
  constructor(statusCode, message, options = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = options.code || 'REQUEST_ERROR';
    this.details = options.details;
    this.isOperational = true;
  }
}

export default AppError;
