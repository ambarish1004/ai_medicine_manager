import Medicine from '../models/Medicine.js';
import { mockStore, isMockMode } from '../config/mockStore.js';

export const getMedicines = async (req, res, next) => {
  try {
    if (isMockMode()) {
      const userId = req.user._id;
      const medicines = mockStore.medicines[userId] || [];
      return res.json({ data: medicines });
    }

    const medicines = await Medicine.find({ userId: req.user._id }).sort('medicineName');
    res.json({ data: medicines });
  } catch (error) {
    next(error);
  }
};

export const getMedicineById = async (req, res, next) => {
  try {
    if (isMockMode()) {
      const userId = req.user._id;
      const medicines = mockStore.medicines[userId] || [];
      const medicine = medicines.find((m) => m._id === req.params.id);
      if (!medicine) {
        return res.status(404).json({ message: 'Medicine not found' });
      }
      return res.json({ data: medicine });
    }

    const medicine = await Medicine.findOne({ _id: req.params.id, userId: req.user._id });
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found' });
    }
    res.json({ data: medicine });
  } catch (error) {
    next(error);
  }
};

export const addMedicine = async (req, res, next) => {
  try {
    const { medicineName, dosage, schedule, startDate } = req.body;

    if (isMockMode()) {
      const userId = req.user._id;
      if (!mockStore.medicines[userId]) {
        mockStore.medicines[userId] = [];
      }
      const medicine = {
        _id: `med_${Date.now()}`,
        userId,
        medicineName: medicineName.trim(),
        dosage: dosage.trim(),
        schedule,
        startDate: startDate ? new Date(startDate) : undefined,
        adherenceLogs: [],
        createdAt: new Date(),
      };
      mockStore.medicines[userId].push(medicine);
      mockStore.save();
      return res.status(201).json({ data: medicine });
    }

    const medicine = await Medicine.create({
      userId: req.user._id,
      medicineName: medicineName.trim(),
      dosage: dosage.trim(),
      schedule,
      startDate: startDate ? new Date(startDate) : undefined,
    });
    res.status(201).json({ data: medicine });
  } catch (error) {
    next(error);
  }
};

export const updateMedicine = async (req, res, next) => {
  try {
    const { medicineName, dosage, schedule } = req.body;

    if (isMockMode()) {
      const userId = req.user._id;
      const medicines = mockStore.medicines[userId] || [];
      const medicine = medicines.find((m) => m._id === req.params.id);
      if (!medicine) {
        return res.status(404).json({ message: 'Medicine not found or not owned by user' });
      }
      medicine.medicineName = medicineName?.trim() || medicine.medicineName;
      medicine.dosage = dosage?.trim() || medicine.dosage;
      medicine.schedule = schedule || medicine.schedule;
      mockStore.save();
      return res.json({ data: medicine });
    }

    const medicine = await Medicine.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        medicineName: medicineName?.trim(),
        dosage: dosage?.trim(),
        schedule,
      },
      { new: true, runValidators: true }
    );

    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found or not owned by user' });
    }

    res.json({ data: medicine });
  } catch (error) {
    next(error);
  }
};

export const deleteMedicine = async (req, res, next) => {
  try {
    if (isMockMode()) {
      const userId = req.user._id;
      const medicines = mockStore.medicines[userId] || [];
      const index = medicines.findIndex((m) => m._id === req.params.id);
      if (index === -1) {
        return res.status(404).json({ message: 'Medicine not found or not owned by user' });
      }
      medicines.splice(index, 1);
      mockStore.save();
      return res.json({ message: 'Medicine deleted' });
    }

    const medicine = await Medicine.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found or not owned by user' });
    }
    res.json({ message: 'Medicine deleted' });
  } catch (error) {
    next(error);
  }
};

export const logDoseTaken = async (req, res, next) => {
  try {
    const { takenAt, scheduledFor, schedule, note } = req.body;

    if (isMockMode()) {
      const userId = req.user._id;
      const medicines = mockStore.medicines[userId] || [];
      const medicine = medicines.find((m) => m._id === req.params.id);
      if (!medicine) {
        return res.status(404).json({ message: 'Medicine not found or not owned by user' });
      }

      const actualTakenAt = new Date(takenAt);
      const scheduledDate = new Date(scheduledFor);
      const delayMinutes = Math.round((actualTakenAt - scheduledDate) / 60000);

      const adherenceEntry = {
        schedule,
        scheduledFor: scheduledDate,
        takenAt: actualTakenAt,
        delayMinutes,
        note: note?.trim(),
      };

      medicine.adherenceLogs.push(adherenceEntry);
      mockStore.save();
      return res.status(201).json({ data: adherenceEntry });
    }

    const medicine = await Medicine.findOne({ _id: req.params.id, userId: req.user._id });
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found or not owned by user' });
    }

    const actualTakenAt = new Date(takenAt);
    const scheduledDate = new Date(scheduledFor);
    const delayMinutes = Math.round((actualTakenAt - scheduledDate) / 60000);

    const adherenceEntry = {
      schedule,
      scheduledFor: scheduledDate,
      takenAt: actualTakenAt,
      delayMinutes,
      note: note?.trim(),
    };

    medicine.adherenceLogs.push(adherenceEntry);
    await medicine.save();

    res.status(201).json({ data: adherenceEntry });
  } catch (error) {
    next(error);
  }
};
