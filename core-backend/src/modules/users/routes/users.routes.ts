import { Router } from 'express';
import { authGuard } from '../../auth/services/jwt';
import { db } from '../../../infra/database/db';


export const usersRouter = Router();


usersRouter.get('/', authGuard('ADMIN'), (_req, res) => {
    const rows = db.prepare('SELECT id, email, role, created_at FROM users').all();
    res.json({ users: rows });
});