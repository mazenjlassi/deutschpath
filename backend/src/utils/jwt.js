import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signAuthToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    issuer: 'deutschpath-api',
    audience: 'deutschpath-web',
  });
}

export function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret, {
    issuer: 'deutschpath-api',
    audience: 'deutschpath-web',
  });
}
