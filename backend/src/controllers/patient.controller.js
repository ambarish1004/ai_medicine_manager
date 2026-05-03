import Patient from '../models/patient.model.js';

export const getPatients = async (req, res, next) => {
  try {
    const patients = await Patient.find({ createdBy: req.user.id });
    res.json(patients);
  } catch (error) {
    next(error);
  }
};

export const getPatientById = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ _id: req.params.id, createdBy: req.user.id });
    if (!patient) return res.status(404).json({ message: 'Patient not found' });
    res.json(patient);
  } catch (error) {
    next(error);
  }
};

export const createPatient = async (req, res, next) => {
  try {
    const patient = await Patient.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json(patient);
  } catch (error) {
    next(error);
  }
};
