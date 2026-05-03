import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import { mockStore, isMockMode } from '../config/mockStore.js';

export const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  let token;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Authorization token missing' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (isMockMode()) {
      const user = mockStore.users.find((u) => u._id === decoded.id);
      if (!user) {
        return res.status(401).json({ message: 'User not found' });
      }
      req.user = { _id: user._id, email: user.email, name: user.name };
    } else {
      req.user = await User.findById(decoded.id).select('-password');
    }
    
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};
