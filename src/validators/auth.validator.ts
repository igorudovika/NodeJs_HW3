import { z } from 'zod';
import { registry } from '../openapi.ts'

export const registerSchema = z.object({
  username: z
    .string({ required_error: 'Username is required' })
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(
      /^[a-zA-Z0-9_]+$/,
      'Username can only contain letters, numbers, and underscores'
    ),

  email: z
    .string({ required_error: 'Email is required' })
    .trim()
    .toLowerCase()
    .email('Invalid email format'),

  password: z
    .string({ required_error: 'Password is required' })
    .min(6, 'Password must be at least 6 characters')
    .max(100, 'Password is too long'),

  name: z
    .string({ required_error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be at most 50 characters'),
});


registry.registerPath({
  method: "post",
  path: "/auth/register",
  summary: "Реєстрація нового користувача",
  tags: ["Auth"],
  request: {
    body: {
      required: true,
      content: {
        "application/json": {
          schema: registerSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Користувача успішно створено",
      content: {
        "application/json": {
          schema: z.object({
            user: z.object({
              id: z.number().openapi({ example: 1 }),
              username: z.string().openapi({ example: "ivan_petrenko" }),
              email: z.string().openapi({ example: "ivan@example.com" }),
              name: z.string().openapi({ example: "Іван" }),
            }),
            accessToken: z.string().openapi({ example: "eyJhbGci..." }),
            refreshToken: z.string().openapi({ example: "eyJhbGci..." }),
          }),
        },
      },
    },
    400: {
      description: "Validation failed",
    },
    409: {
      description: "Username or email already taken",
    },
  },
});



export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Username is required')
    .openapi({ example: 'ivan_petrenko' }),
  password: z
    .string()
    .min(1, 'Password is required')
    .openapi({ example: 'password123' }),
});


registry.registerPath({
  method: 'post',
  path: '/auth/login',
  summary: 'Вхід користувача',
  tags: ['Auth'],
  request: {
    body: {
      required: true,
      content: {
        'application/json': {
          schema: loginSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Успішний вхід',
      content: {
        'application/json': {
          schema: z.object({
            user: z.object({
              id: z.number().openapi({ example: 1 }),
              username: z.string().openapi({ example: 'ivan_petrenko' }),
              email: z.string().openapi({ example: 'ivan@example.com' }),
              name: z.string().openapi({ example: 'Іван' }),
            }),
            accessToken: z.string().openapi({ example: 'eyJhbGci...' }),
            refreshToken: z.string().openapi({ example: 'eyJhbGci...' }),
          }),
        },
      },
    },
    400: {
      description: 'Validation failed',
    },
    401: {
      description: 'Invalid credentials',
    },
  },
});


export const refreshSchema = z.object({
  refreshToken: z
    .string()
    .trim()
    .min(1, 'Refresh token is required')
    .openapi({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }),
});


registry.registerPath({
  method: 'post',
  path: '/auth/refresh',
  summary: 'Оновлення пари токенів (Token Rotation)',
  tags: ['Auth'],
  request: {
    body: {
      required: true,
      content: {
        'application/json': {
          schema: refreshSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: 'Нова пара токенів',
      content: {
        'application/json': {
          schema: z.object({
            accessToken: z.string().openapi({ example: 'eyJhbGci...' }),
            refreshToken: z.string().openapi({ example: 'eyJhbGci...' }),
          }),
        },
      },
    },
    400: {
      description: 'Validation failed',
    },
    401: {
      description: 'Invalid or expired refresh token',
    },
  },
});


// Опционально: тип, выведенный из схемы (удобно использовать в контроллере)
export type RegisterInput = z.infer<typeof registerSchema>;
