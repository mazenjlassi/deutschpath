import bcrypt from 'bcrypt';
import { env } from '../config/env.js';
import { userRepository } from '../repositories/user.repository.js';
import { AppError } from '../utils/AppError.js';
import { signAuthToken } from '../utils/jwt.js';

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export const authService = {
  async register({ name, email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await userRepository.findByEmail(normalizedEmail);

    if (existing) {
      throw new AppError(409, 'An account with this email already exists', { code: 'EMAIL_IN_USE' });
    }

    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    const user = await userRepository.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    return { user, token: signAuthToken(user.id) };
  },

  async login({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await userRepository.findByEmail(normalizedEmail);
    const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !passwordMatches) {
      throw new AppError(401, 'Invalid email or password', { code: 'INVALID_CREDENTIALS' });
    }

    return { user: toPublicUser(user), token: signAuthToken(user.id) };
  },

  async getCurrentUser(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new AppError(401, 'Your session is no longer valid. Please sign in again.', {
        code: 'UNAUTHENTICATED',
      });
    }
    return user;
  },
};

export default authService;
