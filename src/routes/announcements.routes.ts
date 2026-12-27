import { Router } from 'express';
import { getAnnouncements, getAnnouncementById, createAnnouncement, updateAnnouncement, deleteAnnouncement, } from '../controllers/announcements.controller';
import { authenticate } from '../middleware/auth.middleware';
import { uploadImage } from '../middleware/upload.middleware';
import { validate } from '../middleware/validate'; 

import {
  createAnnouncementSchema,
  updateAnnouncementSchema,
} from '../validators/announcements.validator';

const router = Router();

router.get('/', getAnnouncements);
router.get('/:id', getAnnouncementById);
router.post('/', authenticate, uploadImage.single('image'), validate(createAnnouncementSchema), createAnnouncement);
router.patch('/:id', authenticate, uploadImage.single('image'), validate(updateAnnouncementSchema), updateAnnouncement);
router.delete('/:id', authenticate, deleteAnnouncement);	

export default router;
