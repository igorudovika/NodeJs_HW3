import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

vi.hoisted(() => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_key_for_vitest_123456';
  process.env.ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS || 'http://localhost:3000';
});


vi.mock('../prisma/client', () => ({
  default: {
    user: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    refreshToken: {
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

import prisma from '../prisma/client';
import app from '../app';

describe('Auth Unit & Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });


  it('Unit: should hash password and verify it correctly with bcrypt', async () => {
    const rawPassword = 'password123';
    const hash = await bcrypt.hash(rawPassword, 10);

    expect(hash).not.toBe(rawPassword);
    expect(await bcrypt.compare(rawPassword, hash)).toBe(true);
    expect(await bcrypt.compare('wrong_password', hash)).toBe(false);
  });

  
  it('Unit: should sign and verify JWT access token with expected payload', () => {
    const secret = process.env.JWT_SECRET!;
    const token = jwt.sign({ sub: 42, type: 'access' }, secret, { expiresIn: '15m' });

    const decoded = jwt.verify(token, secret) as jwt.JwtPayload;
    expect(decoded.sub).toBe(42);
    expect(decoded.type).toBe('access');
  });


  it('Integration: POST /auth/register returns 201 and tokens for valid data', async () => {
    const mockUser = {
      id: 1,
      username: 'ivan_petrenko',
      email: 'ivan@example.com',
      name: 'Іван',
    };

    vi.mocked(prisma.user.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.$transaction).mockImplementation(async (callback: any) => {
      return callback({
        user: { create: vi.fn().mockResolvedValue(mockUser) },
        refreshToken: { create: vi.fn().mockResolvedValue({ id: 1 }) },
      });
    });

    const response = await request(app)
      .post('/auth/register')
      .send({
        username: 'ivan_petrenko',
        email: 'ivan@example.com',
        password: 'password123',
        name: 'Іван',
      });

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual(mockUser);
    expect(response.body.accessToken).toBeDefined();
    expect(response.body.refreshToken).toBeDefined();
  });


  it('Integration: POST /auth/login returns 401 for invalid password', async () => {
    const hashedPassword = await bcrypt.hash('correct_password', 10);

    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: 1,
      username: 'ivan_petrenko',
      email: 'ivan@example.com',
      name: 'Іван',
      password: hashedPassword,
      createdAt: new Date(),
    });

    const response = await request(app)
      .post('/auth/login')
      .send({
        username: 'ivan_petrenko',
        password: 'wrong_password',
      });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ message: 'Invalid credentials' });
  });
});

