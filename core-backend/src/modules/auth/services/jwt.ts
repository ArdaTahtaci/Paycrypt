import jwt, { Secret, SignOptions } from 'jsonwebtoken';
import { env } from '../../../config/env';
import { NextFunction, Request, Response } from 'express';


export type JwtPayload = { sub: string; role: 'USER' | 'ADMIN' };


export function signJwt(
    payload: JwtPayload,
    expiresIn: SignOptions['expiresIn'] = '1h'
) {
    const secret = env.JWT_SECRET as Secret;
    const opts: SignOptions = { expiresIn };
    return jwt.sign(payload, secret, opts);
}



export function authGuard(requiredRole?: 'ADMIN' | 'USER') {
    return (req: Request, res: Response, next: NextFunction) => {
        const hdr = req.headers.authorization;
        if (!hdr?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
        const token = hdr.slice(7);

        try {
            const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
            (req as any).user = decoded;

            if (requiredRole && decoded.role !== requiredRole) {
                return res.status(403).json({ error: 'Forbidden' });
            }
            next();
        } catch {
            return res.status(401).json({ error: 'Invalid token' });
        }
    };
}