import mongoose from 'mongoose';

const connectDatabase = async (mongoUri) => {
  if (!mongoUri || mongoUri === 'mock') {
    console.log('Running in MOCK mode. Data will not persist.');
    return;
  }

  try {
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Connected to MongoDB');
  } catch (error) {
    console.warn('MongoDB connection failed:', error.message);
    console.log('Falling back to MOCK mode. Data will not persist.');
  }
};

export default connectDatabase;
