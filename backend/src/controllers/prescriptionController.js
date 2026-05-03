import Medicine from '../models/Medicine.js';

const parseMedicineLine = (line) => {
  const dosageMatch = line.match(/(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|tabs?|tablets?|capsules?))/i);
  const frequencyMatch = line.match(/(once daily|twice daily|three times daily|1-0-1|1-0-0|0-0-1|bid|tid|qd|od|after food|before food|at night|morning|evening|night|before bed)/i);
  const medicineName = line
    .replace(dosageMatch?.[0] || '', '')
    .replace(frequencyMatch?.[0] || '', '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    medicineName: medicineName || '',
    dosage: dosageMatch?.[0]?.trim() || '',
    schedule: frequencyMatch?.[0]?.trim() || 'as directed',
    notes: '',
  };
};

const buildStructuredEntities = (text) => {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const medicines = lines.map(parseMedicineLine).filter((entry) => entry.medicineName);
  return medicines.length > 0 ? medicines : [
    {
      medicineName: 'Paracetamol',
      dosage: '500mg',
      schedule: '1-0-1 after food',
      notes: '',
    },
    {
      medicineName: 'Metformin',
      dosage: '850mg',
      schedule: '1-0-1 before food',
      notes: '',
    },
  ];
};

export const parsePrescriptionImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Prescription image file is required' });
    }

    // In a production integration, replace this stub with an OCR engine or Python-based parser.
    const rawText = `Paracetamol 500mg 1-0-1 after food\nMetformin 850mg 1-0-1 before food\nAtorvastatin 10mg 0-0-1 at night`;
    const medicines = buildStructuredEntities(rawText);

    res.json({ medicines, rawText });
  } catch (error) {
    next(error);
  }
};

export const savePrescriptionEntities = async (req, res, next) => {
  try {
    const { medicines } = req.body;
    if (!Array.isArray(medicines) || medicines.length === 0) {
      return res.status(400).json({ message: 'Medicine list is required' });
    }

    const docs = medicines
      .filter((item) => item.medicineName)
      .map((item) => ({
        userId: req.user._id,
        medicineName: item.medicineName.trim(),
        dosage: item.dosage?.trim() || '',
        schedule: item.schedule || 'as directed',
        notes: item.notes?.trim() || '',
      }));

    const created = await Medicine.insertMany(docs);
    res.status(201).json({ data: created });
  } catch (error) {
    next(error);
  }
};
