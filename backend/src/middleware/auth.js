import { env } from '../config/env.js';
import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/AppError.js';
import { verifyAuthToken } from '../utils/jwt.js';

function extractToken(req) {
  const cookieToken = req.cookies?.[env.cookieName];
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

export async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError(401, 'Please sign in to continue', { code: 'UNAUTHENTICATED' });
    }

    let payload;
    try {
      payload = verifyAuthToken(token);
    } catch {
      throw new AppError(401, 'Your session is invalid or has expired. Please sign in again.', {
        code: 'UNAUTHENTICATED',
      });
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      throw new AppError(401, 'Your session is invalid or has expired. Please sign in again.', {
        code: 'UNAUTHENTICATED',
      });
    }

    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError(401, 'Your session is no longer valid. Please sign in again.', {
        code: 'UNAUTHENTICATED',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

export default authenticate;
