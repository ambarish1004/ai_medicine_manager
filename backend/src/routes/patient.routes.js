import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { getPatients, getPatientById, createPatient } from '../controllers/patient.controller.js';

const router = Router();

router.use(protect);
router.get('/', getPatients);
router.get('/:id', getPatientById);
router.post('/', createPatient);

export default router;
