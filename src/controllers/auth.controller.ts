import crypto from 'crypto';
import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../../prisma/client';
import logger from '../logger';

const JWT_SECRET = process.env.JWT_SECRET!;

function generateTokenPair(userId: number) {
  const accessToken = jwt.sign(
    { sub: userId, type: 'access' },
    JWT_SECRET,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { sub: userId, type: 'refresh', jti: crypto.randomUUID() },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return { accessToken, refreshToken, refreshExpiresAt };
}

// POST /auth/register
export const register = async (req: Request, res: Response) => {
  const { username, email, password, name } = req.body;

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
    select: { id: true },
  });

  if (existingUser) {
    return res.status(409).json({
      message: 'Username or email already taken',
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        username,
        email,
        password: hashedPassword,
        name,
      },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
      },
    });

    const { accessToken, refreshToken, refreshExpiresAt } = generateTokenPair(user.id);

    await tx.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      },
    });

    return { user, accessToken, refreshToken };
  });

  logger.info({ userId: result.user.id, username: result.user.username }, 'New user registered');
  return res.status(201).json(result);
};

// POST /auth/login
export const login = async (req: Request, res: Response) => {
  const { username, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      password: true,
    },
  });

  if (!user) {
    return res.status(401).json({
      message: 'Invalid credentials',
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return res.status(401).json({
      message: 'Invalid credentials',
    });
  }

  const { accessToken, refreshToken, refreshExpiresAt } = generateTokenPair(user.id);

  await prisma.$transaction([
    prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    }),
    prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt: refreshExpiresAt,
      },
    }),
  ]);

  const { password: _, ...userWithoutPassword } = user;

  logger.info({ userId: user.id, username: user.username }, 'User logged in');
  return res.status(200).json({
    user: userWithoutPassword,
    accessToken,
    refreshToken,
  });
};

// POST /auth/refresh
export const refresh = async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  let decoded: string | jwt.JwtPayload;
  try {
    decoded = jwt.verify(refreshToken, JWT_SECRET);
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired refresh token',
    });
  }

  if (
    typeof decoded === 'string' ||
    decoded.type !== 'refresh' ||
    !decoded.sub
  ) {
    return res.status(401).json({
      message: 'Invalid token type',
    });
  }

  const storedToken = await prisma.refreshToken.findUnique({
    where: { token: refreshToken },
  });

  if (!storedToken || storedToken.expiresAt < new Date()) {
    if (storedToken) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    }
    return res.status(401).json({
      message: 'Refresh token not found or expired',
    });
  }

  const userId = Number(decoded.sub);
  const {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    refreshExpiresAt: newExpiresAt,
  } = generateTokenPair(userId);

  await prisma.$transaction([
    prisma.refreshToken.delete({
      where: { id: storedToken.id },
    }),
    prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId,
        expiresAt: newExpiresAt,
      },
    }),
  ]);

  return res.status(200).json({
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  });
};

export const logout = async (req: Request, res: Response) => {
  const userId = req.user!.sub;
  await prisma.refreshToken.deleteMany({
    where: { userId },
  });

  return res.status(204).send();
};

export const getMe = async (req: Request, res: Response) => {
  const userId = req.user!.sub;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
      createdAt: true,
    },
  });

  if (!user) {
    return res.status(404).json({
      message: 'User not found',
    });
  }

  return res.status(200).json(user);
};
