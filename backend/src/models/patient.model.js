import mongoose from 'mongoose';

const medicalRecordSchema = new mongoose.Schema({
  date: Date,
  notes: String,
  diagnosis: String,
  medications: [String],
});

const patientSchema = new mongoose.Schema({
  name: { type: String, required: true },
  dob: Date,
  gender: String,
  conditions: [String],
  records: [medicalRecordSchema],
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

const Patient = mongoose.model('Patient', patientSchema);
export default Patient;
