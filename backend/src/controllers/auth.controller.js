import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/user.model.js';
import { mockStore, isMockMode } from '../config/mockStore.js';

const createToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
};

export const register = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    if (isMockMode()) {
      const existingUser = mockStore.users.find((u) => u.email === email);
      if (existingUser) {
        return res.status(409).json({ message: 'Email is already registered' });
      }
      const user = {
        _id: `mock_${Date.now()}`,
        email,
        name,
        password: hashedPassword,
      };
      mockStore.users.push(user);
      mockStore.save();
      const token = createToken(user._id);
      return res.status(201).json({ user: { id: user._id, email: user.email, name: user.name }, token });
    }

    const user = await User.create({ email, password: hashedPassword, name });
    const token = createToken(user._id);
    res.status(201).json({ user: { id: user._id, email: user.email, name: user.name }, token });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (isMockMode()) {
      const user = mockStore.users.find((u) => u.email === email);
      if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }
      const token = createToken(user._id);
      return res.json({ user: { id: user._id, email: user.email, name: user.name }, token });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = createToken(user._id);
    res.json({ user: { id: user._id, email: user.email, name: user.name }, token });
  } catch (error) {
    next(error);
  }
};
