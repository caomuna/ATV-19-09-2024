import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { listUsers } from '../services/user.services';

export const userRouter = Router();
userRouter.get('/', requireAuth, async (_req, res, next) => {
  try {
    const users = await listUsers();
    return res.json({ users });
  } catch (error) { return next(error); }
});
