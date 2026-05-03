import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { addMedicine } from '../api/medicineService.js';

const scheduleOptions = [
  { label: 'Morning', value: 'morning' },
  { label: 'Afternoon', value: 'afternoon' },
  { label: 'Evening', value: 'evening' },
  { label: 'Night', value: 'night' },
];

const AddMedicine = () => {
  const [formValues, setFormValues] = useState({
    medicineName: '',
    dosage: '',
    schedule: ['morning'],
    startDate: '',
  });
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (field, value) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
  };

  const toggleSchedule = (value) => {
    setFormValues((prev) => {
      const current = prev.schedule || [];
      const next = current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value];
      return { ...prev, schedule: next.length ? next : [value] };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus(null);

    try {
      await addMedicine({
        medicineName: formValues.medicineName,
        dosage: formValues.dosage,
        schedule: formValues.schedule,
        startDate: formValues.startDate || undefined,
      });
      setStatus({ type: 'success', message: 'Medicine added successfully.' });
      navigate('/dashboard');
    } catch (error) {
      setStatus({ type: 'error', message: 'Unable to add medicine at this time.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1>Add Medicine</h1>
          <p>Register a new medication and track it through the patient plan.</p>
        </div>
      </header>

      <div className="grid-columns">
        <section className="panel form-panel">
          <h2>New medicine details</h2>
          <p className="section-copy">
            Add a medication once and choose all scheduled daily doses. The app will then let you mark each dose when taken.
          </p>
          <form className="medicine-form" onSubmit={handleSubmit}>
            <label>
              Medicine name
              <input
                type="text"
                value={formValues.medicineName}
                onChange={(event) => handleChange('medicineName', event.target.value)}
                placeholder="e.g. Metformin"
                required
              />
            </label>
            <label>
              Dosage
              <input
                type="text"
                value={formValues.dosage}
                onChange={(event) => handleChange('dosage', event.target.value)}
                placeholder="e.g. 850mg"
                required
              />
            </label>
            <fieldset>
              <legend>Schedule</legend>
              <p className="field-help">
                Select all planned times for this medication so the system can track each dose.
              </p>
              <div className="checkbox-grid">
                {scheduleOptions.map((option) => (
                  <label key={option.value} className="checkbox-option">
                    <input
                      type="checkbox"
                      checked={formValues.schedule.includes(option.value)}
                      onChange={() => toggleSchedule(option.value)}
                    />
                    {option.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label>
              Start date
              <input
                type="date"
                value={formValues.startDate}
                onChange={(event) => handleChange('startDate', event.target.value)}
              />
            </label>
            <div className="form-actions">
              <button type="submit" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save medicine'}
              </button>
              <button type="button" className="secondary-button" onClick={() => navigate('/dashboard')}>
                Cancel
              </button>
            </div>
            {status && (
              <p className={status.type === 'error' ? 'status-error' : 'status-success'}>{status.message}</p>
            )}
          </form>
        </section>

        <aside className="panel info-panel">
          <h2>Schedule guidance</h2>
          <p>Recommended times help maintain consistent adherence and reduce missed doses.</p>
          <div className="pill-grid">
            {scheduleOptions.map((option) => (
              <span key={option.value} className="pill">
                {option.label}
              </span>
            ))}
          </div>

          <div className="card-summary">
            <p className="small-label">Risk category</p>
            <strong>Moderate</strong>
          </div>

          <div className="card-summary">
            <p className="small-label">Safety alert</p>
            <strong>Check drug interactions</strong>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default AddMedicine;
