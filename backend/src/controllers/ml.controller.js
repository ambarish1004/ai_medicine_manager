import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { retrainModel } from '../services/mlService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const trainingDataPath = path.join(__dirname, '../../../ml/data/synthetic_adherence.csv');

const requiredTrainingColumns = [
  'user_id',
  'medicine_name',
  'dosage',
  'schedule',
  'scheduled_for',
  'taken_at',
  'time_of_day',
  'delay_minutes',
  'adherence',
  'side_effects',
  'consistency_score',
];

const sanitizeRecord = (record) => {
  if (typeof record !== 'object' || record === null) {
    throw new Error('Each record must be an object');
  }

  const sanitized = {};
  requiredTrainingColumns.forEach((column) => {
    if (!(column in record)) {
      throw new Error(`Training record is missing required field: ${column}`);
    }
    sanitized[column] = record[column];
  });
  return sanitized;
};

const escapeCsvValue = (value) => {
  if (value === undefined || value === null) {
    return '';
  }
  const encoded = String(value).replace(/"/g, '""');
  if (/[",\n]/.test(encoded)) {
    return `"${encoded}"`;
  }
  return encoded;
};

const writeCsvHeader = () => {
  const header = requiredTrainingColumns.join(',');
  fs.writeFileSync(trainingDataPath, `${header}\n`, { encoding: 'utf8' });
};

export const runInference = async (req, res, next) => {
  try {
    const { patientData } = req.body;
    res.json({ prediction: 'pending', input: patientData });
  } catch (error) {
    next(error);
  }
};

export const storeTrainingData = async (req, res, next) => {
  try {
    const { new_records: newRecords, records } = req.body;
    const entries = Array.isArray(newRecords) ? newRecords : Array.isArray(records) ? records : [];

    if (!entries.length) {
      return res.status(400).json({ message: 'new_records array is required' });
    }

    const sanitizedRows = entries.map((record) => sanitizeRecord(record));

    if (!fs.existsSync(path.dirname(trainingDataPath))) {
      fs.mkdirSync(path.dirname(trainingDataPath), { recursive: true });
    }

    if (!fs.existsSync(trainingDataPath) || fs.statSync(trainingDataPath).size === 0) {
      writeCsvHeader();
    }

    const lines = sanitizedRows
      .map((row) => requiredTrainingColumns.map((column) => escapeCsvValue(row[column])).join(','))
      .join('\n');

    fs.appendFileSync(trainingDataPath, `${lines}\n`, { encoding: 'utf8' });

    res.status(201).json({ message: 'Training data stored successfully', appended: sanitizedRows.length });
  } catch (error) {
    next(error);
  }
};

export const retrainModelController = async (req, res, next) => {
  try {
    const { new_records: newRecords } = req.body ?? {};
    const payload = newRecords ? { new_records: newRecords } : null;
    const result = await retrainModel(payload);
    res.json(result);
  } catch (error) {
    next(error);
  }
};
