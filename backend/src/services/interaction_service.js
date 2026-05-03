const normalizeDrugName = (value) => {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const INTERACTION_DATASET = [
  {
    drugA: 'aspirin',
    drugB: 'warfarin',
    severity: 'high',
    description: 'Concurrent use of aspirin and warfarin increases bleeding risk and requires close monitoring.',
  },
  {
    drugA: 'lisinopril',
    drugB: 'potassium',
    severity: 'high',
    description: 'Lisinopril can raise potassium levels; avoid adding potassium supplements without monitoring.',
  },
  {
    drugA: 'metformin',
    drugB: 'contrast',
    severity: 'moderate',
    description: 'Iodinated contrast media may increase the risk of lactic acidosis while taking metformin.',
  },
  {
    drugA: 'simvastatin',
    drugB: 'clarithromycin',
    severity: 'high',
    description: 'Clarithromycin increases simvastatin levels and significantly raises the risk of muscle toxicity.',
  },
  {
    drugA: 'ibuprofen',
    drugB: 'lisinopril',
    severity: 'moderate',
    description: 'NSAIDs such as ibuprofen may reduce the effectiveness of lisinopril and affect kidney function.',
  },
  {
    drugA: 'atorvastatin',
    drugB: 'grapefruit',
    severity: 'moderate',
    description: 'Grapefruit products can increase atorvastatin blood levels and raise the risk of muscle injury.',
  },
  {
    drugA: 'warfarin',
    drugB: 'amiodarone',
    severity: 'high',
    description: 'Amiodarone can potentiate warfarin and increase bleeding risk, requiring dose adjustment.',
  },
  {
    drugA: 'citalopram',
    drugB: 'tramadol',
    severity: 'moderate',
    description: 'Citalopram and tramadol together may increase serotonin syndrome risk.',
  },
  {
    drugA: 'metformin',
    drugB: 'alcohol',
    severity: 'moderate',
    description: 'Excessive alcohol use increases the risk of lactic acidosis while taking metformin.',
  },
  {
    drugA: 'methotrexate',
    drugB: 'ibuprofen',
    severity: 'high',
    description: 'NSAIDs can reduce methotrexate clearance and increase toxicity.',
  },
];

const findInteractions = (medicineNames = []) => {
  const normalizedNames = medicineNames.map(normalizeDrugName);

  return INTERACTION_DATASET.filter((interaction) => {
    const a = normalizeDrugName(interaction.drugA);
    const b = normalizeDrugName(interaction.drugB);

    const foundA = normalizedNames.some((name) => name.includes(a) || a.includes(name));
    const foundB = normalizedNames.some((name) => name.includes(b) || b.includes(name));

    return foundA && foundB;
  }).map((interaction) => ({
    ...interaction,
    drugs: [interaction.drugA, interaction.drugB],
  }));
};

const calculateAdherenceScore = (adherenceLogs = []) => {
  if (!Array.isArray(adherenceLogs) || adherenceLogs.length === 0) {
    return {
      total: 0,
      onTime: 0,
      onTimeRatio: 0,
      averageDelayMinutes: 0,
    };
  }

  const total = adherenceLogs.length;
  const totalDelay = adherenceLogs.reduce((sum, entry) => sum + (entry.delayMinutes || 0), 0);
  const onTime = adherenceLogs.filter((entry) => Math.abs(entry.delayMinutes || 0) <= 15).length;

  return {
    total,
    onTime,
    onTimeRatio: total ? onTime / total : 0,
    averageDelayMinutes: total ? totalDelay / total : 0,
  };
};

const buildInteractionAlerts = (medicines = []) => {
  const medicineNames = medicines.map((medicine) => medicine.medicineName || '');
  return findInteractions(medicineNames).map((interaction) => ({
    type: 'drug_interaction',
    severity: interaction.severity,
    title: `Potential interaction: ${interaction.drugA} + ${interaction.drugB}`,
    description: interaction.description,
    drugs: interaction.drugs,
  }));
};

const buildAdherenceAlerts = (medicines = []) => {
  return medicines.reduce((alerts, medicine) => {
    const score = calculateAdherenceScore(medicine.adherenceLogs);

    if (score.total === 0) {
      return alerts.concat({
        type: 'adherence_warning',
        severity: 'low',
        title: `No adherence history for ${medicine.medicineName}`,
        description: 'No dose tracking exists yet. Encourage the patient to log medication intake for better safety monitoring.',
        medicineName: medicine.medicineName,
      });
    }

    if (score.onTimeRatio < 0.75 || score.averageDelayMinutes > 30) {
      const details = [];
      if (score.onTimeRatio < 0.75) {
        details.push(`Only ${Math.round(score.onTimeRatio * 100)}% of doses were taken on time`);
      }
      if (score.averageDelayMinutes > 30) {
        details.push(`average delay was ${Math.round(score.averageDelayMinutes)} minutes`);
      }

      alerts.push({
        type: 'adherence_warning',
        severity: 'medium',
        title: `Low adherence detected for ${medicine.medicineName}`,
        description: `Adherence patterns indicate ${details.join(' and ')}. Review the dosing schedule or follow-up with the patient.`, 
        medicineName: medicine.medicineName,
        adherence: score,
      });
    }

    return alerts;
  }, []);
};

const buildRiskAlerts = (riskScore) => {
  if (typeof riskScore !== 'number' || Number.isNaN(riskScore)) {
    return [];
  }

  if (riskScore >= 0.75) {
    return [{
      type: 'risk_alert',
      severity: 'high',
      title: 'High predicted adherence risk',
      description: `Predicted risk is ${Math.round(riskScore * 100)}%. Additional review and intervention are recommended.`, 
      riskScore,
    }];
  }

  if (riskScore >= 0.5) {
    return [{
      type: 'risk_alert',
      severity: 'medium',
      title: 'Moderate predicted adherence risk',
      description: `Predicted risk is ${Math.round(riskScore * 100)}%. Monitor adherence closely and consider reminders.`,
      riskScore,
    }];
  }

  return [];
};

export const generateSafetyAlerts = ({ medicines = [], riskScore = null } = {}) => {
  const interactionAlerts = buildInteractionAlerts(medicines);
  const adherenceAlerts = buildAdherenceAlerts(medicines);
  const riskAlerts = buildRiskAlerts(riskScore);

  const summary = [];
  if (interactionAlerts.length) summary.push(`${interactionAlerts.length} interaction alert(s)`);
  if (adherenceAlerts.length) summary.push(`${adherenceAlerts.length} adherence alert(s)`);
  if (riskAlerts.length) summary.push(`${riskAlerts.length} risk alert(s)`);

  return {
    interactionAlerts,
    adherenceAlerts,
    riskAlerts,
    summary: summary.length ? summary.join(', ') : 'No safety alerts detected.',
    lastUpdated: new Date().toISOString(),
  };
};

export const getInteractionDataset = () => INTERACTION_DATASET.map((interaction) => ({
  drugA: interaction.drugA,
  drugB: interaction.drugB,
  severity: interaction.severity,
  description: interaction.description,
}));
