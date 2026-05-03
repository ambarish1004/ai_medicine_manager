import { Router } from 'express';
import {
  getMedicines,
  getMedicineById,
  addMedicine,
  updateMedicine,
  deleteMedicine,
  logDoseTaken,
} from '../controllers/medicineController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateMedicinePayload, validateDoseLogPayload } from '../validations/medicineValidation.js';

const router = Router();

router.use(protect);

router.get('/', getMedicines);
router.get('/:id', getMedicineById);
router.post('/', validateMedicinePayload, addMedicine);
router.put('/:id', validateMedicinePayload, updateMedicine);
router.delete('/:id', deleteMedicine);
router.post('/:id/log', validateDoseLogPayload, logDoseTaken);

export default router;
