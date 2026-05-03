const validSchedules = ['morning', 'afternoon', 'evening', 'night'];

export const validateMedicinePayload = (req, res, next) => {
  const { medicineName, dosage, schedule } = req.body;

  if (!medicineName || typeof medicineName !== 'string' || !medicineName.trim()) {
    return res.status(400).json({ message: 'medicineName is required and must be a non-empty string' });
  }

  if (!dosage || typeof dosage !== 'string' || !dosage.trim()) {
    return res.status(400).json({ message: 'dosage is required and must be a non-empty string' });
  }

  if (!Array.isArray(schedule) || schedule.length === 0) {
    return res.status(400).json({ message: 'schedule must be a non-empty array of values' });
  }

  for (const item of schedule) {
    if (!validSchedules.includes(item)) {
      return res.status(400).json({ message: `schedule values must be one of: ${validSchedules.join(', ')}` });
    }
  }

  next();
};

export const validateDoseLogPayload = (req, res, next) => {
  const { takenAt, scheduledFor, schedule } = req.body;

  if (!takenAt || isNaN(new Date(takenAt).getTime())) {
    return res.status(400).json({ message: 'takenAt is required and must be a valid date string' });
  }

  if (!scheduledFor || isNaN(new Date(scheduledFor).getTime())) {
    return res.status(400).json({ message: 'scheduledFor is required and must be a valid date string' });
  }

  if (!schedule || !validSchedules.includes(schedule)) {
    return res.status(400).json({ message: `schedule is required and must be one of: ${validSchedules.join(', ')}` });
  }

  next();
};
