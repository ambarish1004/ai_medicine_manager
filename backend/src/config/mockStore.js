import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../../data');
const dataFile = path.join(dataDir, 'mockStore.json');

const ensureDataFile = () => {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(dataFile)) {
    fs.writeFileSync(dataFile, JSON.stringify({ users: [], medicines: {}, feedback: [] }, null, 2));
  }
};

const loadStore = () => {
  try {
    ensureDataFile();
    const raw = fs.readFileSync(dataFile, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      medicines: parsed.medicines && typeof parsed.medicines === 'object' ? parsed.medicines : {},
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
    };
  } catch (error) {
    console.error('Failed to load mock store:', error);
    return { users: [], medicines: {}, feedback: [] };
  }
};

const persistStore = (store) => {
  try {
    ensureDataFile();
    fs.writeFileSync(dataFile, JSON.stringify(store, null, 2));
  } catch (error) {
    console.error('Failed to save mock store:', error);
  }
};

const initialStore = loadStore();
const users = initialStore.users;
const medicines = initialStore.medicines;
const feedback = initialStore.feedback;

export const mockStore = {
  users,
  medicines,
  feedback,
  save: () => persistStore({ users, medicines, feedback }),
  clear: () => {
    users.length = 0;
    Object.keys(medicines).forEach((key) => delete medicines[key]);
    feedback.length = 0;
    persistStore({ users, medicines, feedback });
  },
};

export const isMockMode = () => process.env.MONGO_URI === 'mock';
