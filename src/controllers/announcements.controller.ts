import { Request, Response } from 'express';
import fs from 'fs/promises';
import logger from '../logger';
import prisma from '../../prisma/client';
import { uploadToCloudinary } from '../config/cloudinary';
import { getAnnouncementsQuerySchema, announcementIdParamSchema } from '../validators/announcements.validator';

const announcementSelect = {
  id: true,
  title: true,
  description: true,
  price: true,
  category: true,
  imageUrl: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      username: true,
      email: true,
      name: true,
    },
  },
};


export const getAnnouncements = async (req: Request, res: Response) => {
  const parsed = getAnnouncementsQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Invalid query parameters',
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  const { page, search, sort } = parsed.data;
  const perPage = 10;
  const skip = (page - 1) * perPage;

  const where = search
    ? {
        title: {
          contains: search,
          mode: 'insensitive' as const,
        },
      }
    : {};

  const [announcements, total] = await Promise.all([
    prisma.announcement.findMany({
      where,
      orderBy: {
        createdAt: sort === 'oldest' ? 'asc' : 'desc',
      },
      skip,
      take: perPage,
      select: {
        id: true,
        title: true,
        description: true,
        price: true,
        category: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            name: true,
          },
        },
      },
    }),
    prisma.announcement.count({ where }),
  ]);

  const totalPages = Math.ceil(total / perPage);

  return res.status(200).json({
    data: announcements,
    pagination: {
      total,
      page,
      totalPages,
      perPage,
    },
  });
};


export const getAnnouncementById = async (req: Request, res: Response) => {
  const parsed = announcementIdParamSchema.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Invalid announcement ID',
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  const { id } = parsed.data;

  const announcement = await prisma.announcement.findUnique({
   where: { id },
    select: {
      id: true,
      title: true,
      description: true,
      price: true,
      category: true,
      createdAt: true,
      updatedAt: true,
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          name: true,
        },
      },
    },
  });

  if (!announcement) {
    return res.status(404).json({
      message: 'Announcement not found',
    });
  }

  return res.status(200).json(announcement);
};

export const createAnnouncement = async (req: Request, res: Response) => {
  const { title, description, price, category } = req.body;
  const userId = req.user!.sub;

  let imageUrl: string | undefined;
   if (req.file) {
    imageUrl = await uploadToCloudinary(req.file.path);
  }

  const announcement = await prisma.announcement.create({
    data: {
      title,
      description,
      price,
      category,
      imageUrl,
      userId,
    },
    select: announcementSelect,
  });

  logger.info(
    { announcementId: announcement.id, userId, category: announcement.category },
    'Announcement created'
  );
  if (imageUrl) {
    logger.info('Announcement photo uploaded');
  }
  return res.status(201).json(announcement);
};

export const updateAnnouncement = async (req: Request, res: Response) => {
  const parsed = announcementIdParamSchema.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Invalid announcement ID',
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  if (Object.keys(req.body).length === 0 && !req.file) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({
      message: 'At least one field or image must be provided for update',
    });
  }

    let imageUrl: string | undefined;
   if (req.file) {
    imageUrl = await uploadToCloudinary(req.file.path);
  }


  const { id } = parsed.data;
  const userId = req.user!.sub;

  const existing = await prisma.announcement.findUnique({
    where: { id },
    select: { userId: true },
  });
  if (!existing) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    return res.status(404).json({
      message: 'Announcement not found',
    });
  }

  if (existing.userId !== userId) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    return res.status(403).json({
      message: 'Access denied',
    });
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: req.body,
    select: announcementSelect,
  });


  if (imageUrl) {
    logger.info(
      { announcementId: updated.id, userId, imageUrl },
      'Announcement photo uploaded'
    );
  }
  return res.status(200).json(updated);
};

export const deleteAnnouncement = async (req: Request, res: Response) => {
  const parsed = announcementIdParamSchema.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({
      message: 'Invalid announcement ID',
      errors: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }

  const { id } = parsed.data;
  const userId = req.user!.sub;
  const existing = await prisma.announcement.findUnique({
    where: { id },
    select: { userId: true },
  });

  if (!existing) {
    return res.status(404).json({
      message: 'Announcement not found',
    });
  }

  if (existing.userId !== userId) {
    return res.status(403).json({
      message: 'Access denied',
    });
  }

  await prisma.announcement.delete({
    where: { id },
  });

  return res.status(204).end();
};
