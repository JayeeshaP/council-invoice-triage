import { Router } from 'express';
import multer from 'multer';
import * as c from '../controllers/invoiceController.js';

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    ['application/pdf', 'image/png', 'image/jpeg'].includes(file.mimetype)
      ? cb(null, true)
      : cb(Object.assign(new Error('Only PDF, PNG or JPG files'), { status: 400 })),
});

const router = Router();
router.post('/upload', uploader.single('file'), c.upload);
router.get('/export', c.exportData); // must be declared before /:id
router.get('/', c.list);
router.get('/:id', c.getOne);
router.patch('/:id', c.update);
router.post('/:id/approve', c.approve);
router.post('/:id/flag', c.flag);
router.delete('/:id', c.remove);
export default router;
