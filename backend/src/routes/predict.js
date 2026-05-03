import { Router } from 'express';
import { predictRisk, explainRisk } from '../controllers/predictController.js';

const router = Router();

router.post('/predict-risk', predictRisk);
router.post('/explain-risk', explainRisk);

export default router;
