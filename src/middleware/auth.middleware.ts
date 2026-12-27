import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;

declare global {
  namespace Express {
    interface Request {
      user?: {
        sub: number;
      };
      userId?: number;
    }
  }
}

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Access token is missing or invalid',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    if (
      typeof decoded === 'string' ||
      decoded.type !== 'access' ||
      !decoded.sub
    ) {
      return res.status(401).json({
        message: 'Invalid token type',
      });
    }

    req.user = {sub: Number(decoded.sub)};
    next();
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired access token',
    });
  }
};
	
