import { useState } from 'react';
import { submitFeedback } from '../api/feedbackService.js';

const feedbackOptions = [
  { title: 'UI improvement', description: 'Make the charts more granular and interactive.' },
  { title: 'New medication type', description: 'Add support for supplements and OTC drugs.' },
  { title: 'Safety alert', description: 'Highlight active interactions in the dashboard.' },
];

const Feedback = () => {
  const [formValues, setFormValues] = useState({
    subject: '',
    category: 'General',
    message: '',
  });
  const [status, setStatus] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus(null);

    try {
      await submitFeedback(formValues);
      setStatus({ type: 'success', message: 'Thank you! Your feedback has been submitted.' });
      setFormValues({ subject: '', category: 'General', message: '' });
    } catch (error) {
      setStatus({ type: 'error', message: 'Unable to submit feedback. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1>Feedback</h1>
          <p>Share ideas or report an issue with the medication experience.</p>
        </div>
      </header>

      <section className="grid-columns">
        <article className="panel feedback-form-panel">
          <h2>Send feedback</h2>
          <form className="feedback-form" onSubmit={handleSubmit}>
            <label>
              Subject
              <input
                type="text"
                value={formValues.subject}
                onChange={(event) => handleChange('subject', event.target.value)}
                placeholder="What would you like to tell us?"
                required
              />
            </label>
            <label>
              Category
              <select
                value={formValues.category}
                onChange={(event) => handleChange('category', event.target.value)}
              >
                <option>General</option>
                <option>UI</option>
                <option>Data</option>
                <option>Safety</option>
              </select>
            </label>
            <label>
              Message
              <textarea
                rows="6"
                value={formValues.message}
                onChange={(event) => handleChange('message', event.target.value)}
                placeholder="Share your thoughts here..."
                required
              />
            </label>
            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit feedback'}
            </button>
            {status && (
              <p className={status.type === 'error' ? 'status-error' : 'status-success'}>{status.message}</p>
            )}
          </form>
        </article>

        <article className="panel feedback-list-panel">
          <h2>Recent suggestions</h2>
          <div className="feedback-list">
            {feedbackOptions.map((item) => (
              <div key={item.title} className="feedback-card">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
};

export default Feedback;
