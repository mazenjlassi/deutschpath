import { authService } from '../services/auth.service.js';
import { clearAuthCookie, setAuthCookie } from '../utils/authCookie.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authController = {
  register: asyncHandler(async (req, res) => {
    const { user, token } = await authService.register(req.body);
    setAuthCookie(res, token);
    res.status(201).json({ user });
  }),

  login: asyncHandler(async (req, res) => {
    const { user, token } = await authService.login(req.body);
    setAuthCookie(res, token);
    res.json({ user });
  }),

  logout: (req, res) => {
    clearAuthCookie(res);
    res.json({ message: 'Signed out successfully' });
  },

  me: (req, res) => {
    res.json({ user: req.user });
  },
};

export default authController;
