import {
  extendZodWithOpenApi,
  OpenApiGeneratorV3,
  OpenAPIRegistry,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});


// 1. Реєструємо Bearer-авторизацію (один раз у файлі openapi.ts):
registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

// 2. Реєструємо шлях POST /auth/logout:
registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  summary: 'Вихід користувача (інвалідація refresh токена)',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  responses: {
    204: {
      description: 'Успішний вихід (No Content)',
    },
    401: {
      description: 'Невалідний або відсутній access token',
    },
  },
});


registry.registerPath({
  method: 'get',
  path: '/auth/me',
  summary: 'Профіль поточного користувача',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'Дані автентифікованого користувача',
      content: {
        'application/json': {
          schema: z.object({
            id: z.number().openapi({ example: 1 }),
            username: z.string().openapi({ example: 'ivan_petrenko' }),
            email: z.string().openapi({ example: 'ivan@example.com' }),
            name: z.string().openapi({ example: 'Іван' }),
            createdAt: z.string().datetime().openapi({ example: '2025-01-10T12:00:00.000Z' }),
          }),
        },
      },
    },
    401: {
      description: 'Невалідний або відсутній access token',
    },
    404: {
      description: 'Користувача не знайдено',
    },
  },
});


registry.registerPath({
  method: 'post',
  path: '/auth/logout',
  summary: 'Вихід користувача (інвалідація refresh токена)',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  responses: {
    204: {
      description: 'Успішний вихід (No Content)',
    },
    401: {
      description: 'Access token is missing or invalid',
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


export function generateOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.0",
    info: {
      title: "Your API",
      version: "1.0.0",
      description: "REST API for your project",
    },
    servers: [{ url: "http://localhost:3000" }],
  });
}
