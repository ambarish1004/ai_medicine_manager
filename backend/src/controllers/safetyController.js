import Medicine from '../models/Medicine.js';
import { generateSafetyAlerts, getInteractionDataset } from '../services/interaction_service.js';

export const getSafetyAlerts = async (req, res, next) => {
  try {
    const medicines = await Medicine.find({ userId: req.user._id });
    const riskScore = req.query.risk ? Number(req.query.risk) : null;
    const alerts = generateSafetyAlerts({ medicines, riskScore });

    res.json({ data: { medicines, alerts } });
  } catch (error) {
    next(error);
  }
};

export const checkSafety = async (req, res, next) => {
  try {
    const { medicineNames = [], riskScore = null } = req.body;
    const simulatedMedicines = medicineNames.map((name) => ({
      medicineName: name,
      adherenceLogs: [],
    }));

    const alerts = generateSafetyAlerts({ medicines: simulatedMedicines, riskScore: Number(riskScore) });
    res.json({ data: { alerts } });
  } catch (error) {
    next(error);
  }
};

export const getInteractionRules = (req, res, next) => {
  try {
    const dataset = getInteractionDataset();
    res.json({ data: dataset });
  } catch (error) {
    next(error);
  }
};
