import dotenv from 'dotenv';
import app from './app.js';
import connectDatabase from './config/db.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

connectDatabase(process.env.MONGO_URI);

app.listen(PORT, () => {
  console.log(`Backend server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
