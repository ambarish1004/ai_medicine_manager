import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import authRoutes from './routes/auth.js';
import medicineRoutes from './routes/medicine.js';
import patientRoutes from './routes/patient.routes.js';
import mlRoutes from './routes/ml.routes.js';
import predictRoutes from './routes/predict.js';
import schedulingRoutes from './routes/scheduling.js';
import prescriptionRoutes from './routes/prescriptions.js';
import safetyRoutes from './routes/safety.js';
import feedbackRoutes from './routes/feedback.js';
import errorHandler from './middleware/error.middleware.js';

const app = express();

app.use(express.json());
app.use(cors());
app.use(morgan('dev'));

app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/ml', mlRoutes);
app.use('/api', predictRoutes);
app.use('/api', schedulingRoutes);
app.use('/api', prescriptionRoutes);
app.use('/api', safetyRoutes);
app.use('/api', feedbackRoutes);

app.use(errorHandler);

export default app;
