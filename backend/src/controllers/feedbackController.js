import Feedback from '../models/Feedback.js';

export const submitFeedback = async (req, res, next) => {
  try {
    const { subject, category, message } = req.body;
    if (!subject || !category || !message) {
      return res.status(400).json({ message: 'Subject, category, and message are required.' });
    }

    const feedback = await Feedback.create({
      userId: req.user._id,
      subject: subject.trim(),
      category: category.trim(),
      message: message.trim(),
    });

    res.status(201).json({ data: feedback });
  } catch (error) {
    next(error);
  }
};
