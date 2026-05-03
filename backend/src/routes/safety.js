import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { getSafetyAlerts, checkSafety, getInteractionRules } from '../controllers/safetyController.js';

const router = Router();
router.use(protect);

router.get('/alerts', getSafetyAlerts);
router.post('/check', checkSafety);
router.get('/interactions', getInteractionRules);

export default router;
