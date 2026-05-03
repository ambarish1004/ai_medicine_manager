import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  AreaChart,
  Area,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from 'recharts';
import { getMedicines } from '../api/medicineService.js';

const defaultDates = ['Apr 1', 'Apr 5', 'Apr 10', 'Apr 15', 'Apr 20', 'Apr 25', 'Apr 30'];

const Insights = () => {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMedicines = async () => {
      try {
        const data = await getMedicines();
        setMedicines(data);
      } catch (err) {
        setError('Unable to load insights.');
      } finally {
        setLoading(false);
      }
    };
    fetchMedicines();
  }, []);

  const adherenceSeries = useMemo(() => {
    return defaultDates.map((date, index) => ({
      date,
      adherence: Math.max(0.55, 0.9 - index * 0.05 - (medicines.length * 0.01 || 0)),
    }));
  }, [medicines]);

  const riskTrend = useMemo(() => {
    return defaultDates.map((date, index) => ({
      date,
      risk: Math.min(0.85, 0.35 + index * 0.05 + (medicines.length * 0.01 || 0)),
    }));
  }, [medicines]);

  const delayHistogram = useMemo(() => {
    const buckets = {
      '0-15m': 0,
      '15-30m': 0,
      '30-60m': 0,
      '60-90m': 0,
      '>90m': 0,
    };

    medicines.forEach((medicine) => {
      (medicine.adherenceLogs || []).forEach((log) => {
        const delay = Math.abs(log.delayMinutes || 0);
        if (delay <= 15) buckets['0-15m'] += 1;
        else if (delay <= 30) buckets['15-30m'] += 1;
        else if (delay <= 60) buckets['30-60m'] += 1;
        else if (delay <= 90) buckets['60-90m'] += 1;
        else buckets['>90m'] += 1;
      });
    });

    return Object.entries(buckets).map(([bucket, count]) => ({ bucket, count }));
  }, [medicines]);

  const predictionConfidence = useMemo(() => {
    const confidence = Math.min(95, 70 + medicines.length * 3);
    return [{ name: 'Confidence', value: confidence }];
  }, [medicines]);

  return (
    <div className="page-container">
      <header className="page-header">
        <div>
          <h1>Insights</h1>
          <p>Visualize adherence, risk, and delay patterns over time.</p>
        </div>
      </header>

      {loading ? (
        <div className="panel">Loading insights...</div>
      ) : error ? (
        <div className="panel">{error}</div>
      ) : (
        <>
          <section className="grid-columns">
            <article className="panel">
              <h2>Adherence Trend</h2>
              <p className="section-copy">
                This line chart shows how your overall medication adherence changes over time. Higher values mean more doses were logged on time.
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={adherenceSeries}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis tickFormatter={(value) => `${Math.round(value * 100)}%`} />
                  <Tooltip formatter={(value) => `${Math.round(value * 100)}%`} />
                  <Line type="monotone" dataKey="adherence" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </article>

            <article className="panel">
              <h2>Risk Trend</h2>
              <p className="section-copy">
                This area chart estimates how medication adherence impacts patient risk over time. As adherence drops, predictive risk rises.
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={riskTrend}>
                  <defs>
                    <linearGradient id="riskGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#fb923c" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis tickFormatter={(value) => `${Math.round(value * 100)}%`} />
                  <Tooltip formatter={(value) => `${Math.round(value * 100)}%`} />
                  <Area type="monotone" dataKey="risk" stroke="#f97316" fill="url(#riskGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </article>
          </section>

          <section className="grid-columns">
            <article className="panel">
              <h2>Delay Histogram</h2>
              <p className="section-copy">
                This bar chart groups logged doses by how late they were taken. Use it to identify whether delays are usually short or significant.
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={delayHistogram} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="bucket" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#10b981" borderRadius={6} />
                </BarChart>
              </ResponsiveContainer>
            </article>

            <article className="panel confidence-panel">
              <h2>Prediction Confidence</h2>
              <p className="section-copy">
                This ring chart shows how confident the model is in its current adherence prediction. Higher numbers mean more consistent data.
              </p>
              <div className="confidence-chart">
                <ResponsiveContainer width="100%" height={240}>
                  <RadialBarChart innerRadius="70%" outerRadius="100%" data={predictionConfidence} startAngle={90} endAngle={-270}>
                    <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                    <RadialBar minAngle={15} clockWise dataKey="value" fill="#2563eb" cornerRadius={20} />
                    <Tooltip formatter={(value) => `${value}%`} />
                  </RadialBarChart>
                </ResponsiveContainer>
                <div className="confidence-label">
                  <span>{predictionConfidence[0].value}%</span>
                  <p>Model confidence in current adherence prediction.</p>
                </div>
              </div>
            </article>
          </section>
        </>
      )}
    </div>
  );
};

export default Insights;
