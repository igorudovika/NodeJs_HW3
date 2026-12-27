import { z } from 'zod';
import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { registry } from '../openapi.ts'

extendZodWithOpenApi(z);

export const getAnnouncementsQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1)
    .openapi({ example: 1, description: 'Номер сторінки (за замовчуванням 1)' }),
  search: z
    .string()
    .trim()
    .optional()
    .openapi({ example: 'ноутбук', description: 'Пошук підрядка в title' }),
  sort: z
    .enum(['newest', 'oldest'])
    .default('newest')
    .openapi({ example: 'newest', description: 'Сортування: newest або oldest' }),
});

registry.registerPath({
  method: 'get',
  path: '/announcements',
  summary: 'Список оголошень з пагінацією, пошуком та сортуванням',
  tags: ['Announcements'],
  request: {
    query: getAnnouncementsQuerySchema,
  },
  responses: {
    200: {
      description: 'Список оголошень та інформація про пагінацію',
    },
    400: {
      description: 'Invalid query parameters',
    },
  },
});

export const announcementIdParamSchema = z.object({
  id: z.coerce
    .number()
    .int()
    .positive('ID must be a positive integer')
    .openapi({ example: 5, description: 'ID оголошення' }),
});

registry.registerPath({
  method: 'get',
  path: '/announcements/{id}',
  summary: 'Отримання одного оголошення за ID',
  tags: ['Announcements'],
  request: {
    params: announcementIdParamSchema,
  },
  responses: {
    200: {
      description: 'Повний обʼєкт оголошення з даними автора',
    },
    400: {
      description: 'Invalid announcement ID',
    },
    404: {
      description: 'Announcement not found',
    },
  },
});

export const createAnnouncementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Title must be at least 5 characters')
    .max(50, 'Title must be at most 50 characters')
    .openapi({ example: 'Продам велосипед' }),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must be at most 2000 characters')
    .openapi({ example: 'Гірський велосипед, 21 швидкість' }),
  price: z.coerce
    .number({ message: 'Price must be a number' })
    .positive('Price must be greater than 0')
    .openapi({ example: 8000 }),
  category: z
    .enum(['sale', 'service', 'job', 'other'], {
      message: 'Category must be one of: sale, service, job, other',
    }),
});

registry.registerPath({
  method: 'post',
  path: '/announcements',
  summary: 'Створення нового оголошення',
  tags: ['Announcements'],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      required: true,
      content: {
        'multipart/form-data': {
          schema: createAnnouncementSchema.extend({
          image: z.any().optional().openapi({ type: 'string', format: 'binary' }),
        }),
        },
      },
    },
  },
  responses: {
    201: { description: 'Оголошення успішно створено' },
    400: { description: 'Validation failed' },
    401: { description: 'Access token is missing or invalid' },
  },
});


export const updateAnnouncementSchema = createAnnouncementSchema
  .partial();

// PATCH /announcements/{id}
registry.registerPath({
  method: 'patch',
  path: '/announcements/{id}',
  summary: 'Часткове оновлення оголошення',
  tags: ['Announcements'],
  security: [{ bearerAuth: [] }],
  request: {
    params: announcementIdParamSchema,
    body: {
      required: true,
      content: {
        'multipart/form-data': {
          schema: updateAnnouncementSchema.extend({
          image: z.any().optional().openapi({ type: 'string', format: 'binary' }),
        }),
        },
      },
    },
  },
  responses: {
    200: { description: 'Оголошення успішно оновлено' },
    400: { description: 'Validation failed or invalid ID' },
    401: { description: 'Access token is missing or invalid' },
    403: { description: 'Access denied' },
    404: { description: 'Announcement not found' },
  },
});


registry.registerPath({
  method: 'delete',
  path: '/announcements/{id}',
  summary: 'Видалення оголошення',
  tags: ['Announcements'],
  security: [{ bearerAuth: [] }],
  request: {
    params: announcementIdParamSchema,
  },
  responses: {
    204: { description: 'Оголошення успішно видалено (No Content)' },
    400: { description: 'Invalid announcement ID' },
    401: { description: 'Access token is missing or invalid' },
    403: { description: 'Access denied' },
    404: { description: 'Announcement not found' },
  },
});
