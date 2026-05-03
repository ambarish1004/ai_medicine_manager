import { predictRiskWithModel, explainRiskWithModel } from '../services/mlService.js';

export const predictRisk = async (req, res, next) => {
  try {
    const payload = req.body;

    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ message: 'Request body must be a JSON object' });
    }

    const result = await predictRiskWithModel(payload);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const explainRisk = async (req, res, next) => {
  try {
    const payload = req.body;

    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ message: 'Request body must be a JSON object' });
    }

    const result = await explainRiskWithModel(payload);
    res.json(result);
  } catch (error) {
    next(error);
  }
};
