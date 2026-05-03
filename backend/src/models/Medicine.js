import mongoose from 'mongoose';

const adherenceLogSchema = new mongoose.Schema(
  {
    scheduledFor: { type: Date, required: true },
    takenAt: { type: Date, required: true },
    delayMinutes: { type: Number, required: true },
    schedule: {
      type: String,
      enum: ['morning', 'afternoon', 'evening', 'night'],
      required: true,
    },
    note: { type: String, trim: true },
  },
  { _id: false }
);

const medicineSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    medicineName: { type: String, required: true, trim: true },
    dosage: { type: String, required: true, trim: true },
    schedule: {
      type: [String],
      enum: ['morning', 'afternoon', 'evening', 'night'],
      default: ['morning'],
    },
    startDate: { type: Date },
    adherenceLogs: { type: [adherenceLogSchema], default: [] },
  },
  { timestamps: true }
);

const Medicine = mongoose.model('Medicine', medicineSchema);
export default Medicine;
