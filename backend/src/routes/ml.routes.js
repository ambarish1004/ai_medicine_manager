import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
  runInference,
  storeTrainingData,
  retrainModelController,
} from '../controllers/ml.controller.js';

const router = Router();

router.use(protect);
router.post('/infer', runInference);
router.post('/data', storeTrainingData);
router.post('/retrain', retrainModelController);

export default router;
