import { Router } from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { submitFeedback } from '../controllers/feedbackController.js';

const router = Router();
router.use(protect);
router.post('/feedback', submitFeedback);

export default router;
