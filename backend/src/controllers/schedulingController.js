import { analyzeAdaptiveSchedule } from '../services/scheduling_service.js';

export const optimizeSchedule = async (req, res, next) => {
  try {
    const { medicineId } = req.body;
    if (!medicineId) {
      return res.status(400).json({ message: 'medicineId is required' });
    }

    const result = await analyzeAdaptiveSchedule(req.user._id, medicineId);
    res.json(result);
  } catch (error) {
    next(error);
  }
};
