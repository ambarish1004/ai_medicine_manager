import dotenv from 'dotenv';
import app from './src/app.js';
import connectDatabase from './src/config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

const startServer = async () => {
  await connectDatabase(MONGO_URI);
  app.listen(PORT, () => {
    console.log(`Backend server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

startServer();
