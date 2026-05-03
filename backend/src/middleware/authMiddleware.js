import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { mockStore, isMockMode } from '../config/mockStore.js';

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({ message: 'Authorization token missing' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (isMockMode()) {
      const user = mockStore.users.find((u) => u._id === decoded.id);
      if (!user) {
        return res.status(401).json({ message: 'Unauthorized user' });
      }
      req.user = { _id: user._id, email: user.email, name: user.name };
      return next();
    }

    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'Unauthorized user' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};
