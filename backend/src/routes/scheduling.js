import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { optimizeSchedule } from '../controllers/schedulingController.js';

const router = Router();

router.use(protect);
router.post('/schedule/optimize', optimizeSchedule);

export default router;
