import Medicine from '../models/Medicine.js';

const SCHEDULE_BASE_TIME = {
  morning: '08:00',
  afternoon: '13:00',
  evening: '19:00',
  night: '22:00',
};

const SHIFT_RULES = [
  { threshold: 45, shiftMinutes: 60 },
  { threshold: 20, shiftMinutes: 30 },
  { threshold: 10, shiftMinutes: 15 },
];

const MIN_LOG_COUNT = 3;

const formatTime = (hours, minutes) => {
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

const addMinutes = (timeString, minutesToAdd) => {
  const [hours, minutes] = timeString.split(':').map(Number);
  const total = hours * 60 + minutes + minutesToAdd;
  const newHours = Math.floor(total / 60) % 24;
  const newMinutes = total % 60;
  return formatTime(newHours, newMinutes);
};

const calculateAverageDelay = (delays) => {
  if (!delays.length) return 0;
  return delays.reduce((sum, value) => sum + value, 0) / delays.length;
};

const buildScheduleSuggestions = (medicine) => {
  const logs = [...medicine.adherenceLogs].sort((a, b) => new Date(a.scheduledFor) - new Date(b.scheduledFor));
  const grouped = {};

  logs.forEach((log) => {
    if (!log.schedule || typeof log.delayMinutes !== 'number') return;
    grouped[log.schedule] = grouped[log.schedule] || [];
    grouped[log.schedule].push(log.delayMinutes);
  });

  const schedules = Array.from(new Set([...(medicine.schedule || []), ...Object.keys(grouped)]));
  const suggestions = schedules.map((schedule) => {
    const currentTime = SCHEDULE_BASE_TIME[schedule] || '00:00';
    const delays = grouped[schedule] || [];
    const averageDelay = calculateAverageDelay(delays);
    const sampleCount = delays.length;
    let recommendedShift = 0;
    let suggestedTime = currentTime;
    let reason = 'Insufficient historical data to recommend a schedule change.';

    if (sampleCount >= MIN_LOG_COUNT) {
      for (const rule of SHIFT_RULES) {
        if (averageDelay > rule.threshold) {
          recommendedShift = rule.shiftMinutes;
          suggestedTime = addMinutes(currentTime, recommendedShift);
          reason = `Average delay of ${Math.round(averageDelay)} minutes for ${schedule} doses suggests shifting the scheduled time by +${recommendedShift} minutes.`;
          break;
        }
      }

      if (recommendedShift === 0) {
        reason = `Delay patterns for ${schedule} doses are stable (average ${Math.round(averageDelay)} minutes), no schedule change is recommended.`;
      }
    }

    return {
      schedule,
      currentTime,
      sampleCount,
      averageDelayMinutes: Math.round(averageDelay),
      recommendedShiftMinutes: recommendedShift,
      suggestedTime,
      note: reason,
    };
  });

  const optimizedSchedule = suggestions.map((entry) => {
    if (entry.recommendedShiftMinutes > 0) {
      return `${entry.schedule} (${entry.suggestedTime})`;
    }
    return `${entry.schedule} (${entry.currentTime})`;
  });

  const explanationParts = suggestions
    .filter((entry) => entry.recommendedShiftMinutes > 0)
    .map((entry) => `Delay patterns for ${entry.schedule} doses suggest moving the time to ${entry.suggestedTime}.`);

  const explanation = explanationParts.length
    ? explanationParts.join(' ')
    : 'Current adherence patterns do not require a schedule change at this time.';

  return {
    medicineId: medicine._id,
    medicineName: medicine.medicineName,
    optimizedSchedule,
    suggestions,
    explanation,
  };
};

export const analyzeAdaptiveSchedule = async (userId, medicineId) => {
  const medicine = await Medicine.findOne({ _id: medicineId, userId });
  if (!medicine) {
    throw new Error('Medicine not found or not owned by the authenticated user');
  }

  return buildScheduleSuggestions(medicine);
};
