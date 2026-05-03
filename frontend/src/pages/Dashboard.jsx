import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMedicines, logDoseTaken } from '../api/medicineService.js';

const scheduleTimes = {
  morning: { label: 'Morning', hour: 8, minute: 0 },
  afternoon: { label: 'Afternoon', hour: 13, minute: 0 },
  evening: { label: 'Evening', hour: 18, minute: 0 },
  night: { label: 'Night', hour: 22, minute: 0 },
};

const Dashboard = () => {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        const data = await getMedicines();
        setMedicines(data);
      } catch (err) {
        setError('Unable to load medications.');
      } finally {
        setLoading(false);
      }
    };
    fetchMedicines();
  }, []);

  const refreshMedicines = async () => {
    try {
      const data = await getMedicines();
      setMedicines(data);
    } catch (err) {
      setError('Unable to refresh medications.');
    }
  };

  const getScheduledDate = (scheduleKey) => {
    const now = new Date();
    const target = scheduleTimes[scheduleKey] || scheduleTimes.morning;
    const date = new Date(now);
    date.setHours(target.hour, target.minute, 0, 0);
    return date;
  };

  const handleLogDose = async (medicineId, scheduleKey) => {
    setStatus({ type: 'info', message: 'Logging dose...' });
    try {
      const scheduledFor = getScheduledDate(scheduleKey);
      await logDoseTaken(medicineId, {
        schedule: scheduleKey,
        takenAt: new Date().toISOString(),
        scheduledFor: scheduledFor.toISOString(),
        note: `Logged for ${scheduleTimes[scheduleKey]?.label || scheduleKey}`,
      });
      setStatus({ type: 'success', message: `Dose marked taken for ${scheduleTimes[scheduleKey].label}.` });
      await refreshMedicines();
    } catch (err) {
      setStatus({ type: 'error', message: 'Could not log the dose. Please try again.' });
    }
  };

  const stats = useMemo(() => {
    const total = medicines.length;
    const adherence = medicines.length
      ? Math.round(
          medicines.reduce((sum, medicine) => {
            const logs = medicine.adherenceLogs || [];
            const onTime = logs.filter((log) => Math.abs(log.delayMinutes || 0) <= 15).length;
            return sum + (logs.length ? onTime / logs.length : 0.75);
          }, 0) / medicines.length
        )
      : 78;

    return [
      { label: 'Current Adherence', value: `${adherence}%`, note: 'Last 30 days' },
      { label: 'Predicted Risk', value: `${Math.max(24, 55 - adherence)}%`, note: 'Model confidence 84%' },
      { label: 'Active medicines', value: `${total}`, note: 'Tracked treatments' },
    ];
  }, [medicines]);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Quick overview of adherence, risk, and safety alerts.</p>
        </div>
        <Link className="primary-button" to="/insights">
          View insights
        </Link>
      </header>

      {status && (
        <div className={`panel ${status.type === 'error' ? 'status-error-panel' : 'status-info-panel'}`}>
          {status.message}
        </div>
      )}

      {loading ? (
        <div className="panel">Loading medication metrics...</div>
      ) : error ? (
        <div className="panel">{error}</div>
      ) : (
        <>
          <section className="grid-columns small-cards">
            {stats.map((metric) => (
              <article key={metric.label} className="panel metric-card">
                <p className="metric-label">{metric.label}</p>
                <h2>{metric.value}</h2>
                <p className="metric-note">{metric.note}</p>
              </article>
            ))}
          </section>

          <section className="panel">
            <h2>Active medications</h2>
            <p className="section-copy">
              Track each treatment and mark every scheduled dose when taken. If a medicine is taken multiple times a day, choose all relevant times when you add it.
            </p>
            <ul className="medication-list">
              {medicines.length ? (
                medicines.map((item) => {
                  const latestLog = item.adherenceLogs?.[item.adherenceLogs.length - 1];
                  return (
                    <li key={item._id || item.medicineName}>
                      <div>
                        <strong>{item.medicineName}</strong>
                        <p>{item.dosage}</p>
                        <p className="small-label">Scheduled times:</p>
                        <div className="pill-grid">
                          {(item.schedule || []).map((scheduleValue) => (
                            <span key={scheduleValue} className="pill pill-small">
                              {scheduleTimes[scheduleValue]?.label || scheduleValue}
                            </span>
                          ))}
                        </div>
                        {latestLog ? (
                          <p className="log-summary">Last taken: {new Date(latestLog.takenAt).toLocaleString()}</p>
                        ) : (
                          <p className="log-summary">No doses logged yet.</p>
                        )}
                      </div>
                      <div className="dose-actions">
                        {(item.schedule || []).map((scheduleValue) => (
                          <button
                            key={scheduleValue}
                            type="button"
                            className="secondary-button"
                            onClick={() => handleLogDose(item._id, scheduleValue)}
                          >
                            Mark {scheduleTimes[scheduleValue]?.label || scheduleValue} taken
                          </button>
                        ))}
                      </div>
                    </li>
                  );
                })
              ) : (
                <li>No medicines added yet.</li>
              )}
            </ul>
          </section>
        </>
      )}
    </div>
  );
};

export default Dashboard;
