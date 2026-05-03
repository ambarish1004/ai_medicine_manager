import { Router } from 'express';
import multer from 'multer';
import { protect } from '../middleware/authMiddleware.js';
import { parsePrescriptionImage, savePrescriptionEntities } from '../controllers/prescriptionController.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(protect);
router.post('/ocr/parse', upload.single('file'), parsePrescriptionImage);
router.post('/prescriptions', savePrescriptionEntities);

export default router;
