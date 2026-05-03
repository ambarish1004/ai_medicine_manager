import argparse
import json
import os
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split

from preprocess import load_and_prepare_data
from utils import ensure_directories

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / 'data'
DATA_FILE = DATA_DIR / 'synthetic_adherence.csv'
MODEL_PATH = BASE_DIR / 'models' / 'model.pkl'
SCALER_PATH = BASE_DIR / 'models' / 'scaler.pkl'
LOGISTIC_MODEL_PATH = BASE_DIR / 'models' / 'logistic_model.pkl'
RF_MODEL_PATH = BASE_DIR / 'models' / 'random_forest_model.pkl'

REQUIRED_COLUMNS = [
    'user_id',
    'medicine_name',
    'dosage',
    'schedule',
    'scheduled_for',
    'taken_at',
    'time_of_day',
    'delay_minutes',
    'adherence',
    'side_effects',
    'consistency_score',
]

RISK_THRESHOLDS = {
    'low': 0.33,
    'medium': 0.66,
}


def parse_args():
    parser = argparse.ArgumentParser(description='Retrain the adherence risk model and optionally append new training records.')
    parser.add_argument('--json', action='store_true', help='Read JSON payload from stdin')
    return parser.parse_args()


def load_payload(args):
    if args.json:
        raw = sys.stdin.read()
        if not raw.strip():
            return {}
        try:
            return json.loads(raw)
        except json.JSONDecodeError as error:
            raise ValueError(f'Invalid JSON payload: {error}')
    return {}


def validate_records(records):
    if not isinstance(records, list):
        raise ValueError('new_records must be a list of objects')

    validated = []
    for index, record in enumerate(records):
        if not isinstance(record, dict):
            raise ValueError(f'Record at index {index} must be an object')
        missing = [col for col in REQUIRED_COLUMNS if col not in record]
        if missing:
            raise ValueError(f'Record at index {index} is missing required columns: {missing}')
        validated.append({col: record[col] for col in REQUIRED_COLUMNS})
    return validated


def append_records(records):
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.DataFrame(records)
    if DATA_FILE.exists() and DATA_FILE.stat().st_size > 0:
        df.to_csv(DATA_FILE, mode='a', header=False, index=False)
    else:
        df.to_csv(DATA_FILE, mode='w', header=True, index=False)
    return len(df)


def risk_category(probability: float) -> str:
    if probability <= RISK_THRESHOLDS['low']:
        return 'Low'
    if probability <= RISK_THRESHOLDS['medium']:
        return 'Medium'
    return 'High'


def evaluate_model(model, X_test, y_test, label: str):
    y_prob = model.predict_proba(X_test)[:, 1]
    y_pred = model.predict(X_test)
    auc = roc_auc_score(y_test, y_prob)
    return auc, y_prob


def train_and_save():
    X, y, pipeline = load_and_prepare_data(DATA_DIR)
    risk_target = np.where(y == 0, 1, 0)
    X_train, X_test, y_train, y_test = train_test_split(
        X, risk_target, test_size=0.2, random_state=42, stratify=risk_target
    )

    logistic = LogisticRegression(max_iter=1000, solver='liblinear', class_weight='balanced', random_state=42)
    rf = RandomForestClassifier(n_estimators=200, class_weight='balanced', random_state=42)

    logistic.fit(X_train, y_train)
    rf.fit(X_train, y_train)

    logistic_auc, logistic_probs = evaluate_model(logistic, X_test, y_test, 'Logistic Regression')
    rf_auc, rf_probs = evaluate_model(rf, X_test, y_test, 'Random Forest')

    best_model = rf if rf_auc >= logistic_auc else logistic
    best_label = 'Random Forest' if rf_auc >= logistic_auc else 'Logistic Regression'
    sample_probs = rf_probs if best_model is rf else logistic_probs

    ensure_directories()
    joblib.dump(best_model, MODEL_PATH)
    joblib.dump(pipeline, SCALER_PATH)
    joblib.dump(logistic, LOGISTIC_MODEL_PATH)
    joblib.dump(rf, RF_MODEL_PATH)

    return {
        'selected_model': best_label,
        'logistic_auc': float(logistic_auc),
        'rf_auc': float(rf_auc),
        'saved_model': str(MODEL_PATH),
        'saved_scaler': str(SCALER_PATH),
        'sample_risks': [
            {'probability': float(prob), 'risk_category': risk_category(float(prob))}
            for prob in sample_probs[:5]
        ],
    }


def main():
    args = parse_args()
    payload = load_payload(args)
    new_records = payload.get('new_records', []) if isinstance(payload, dict) else []
    appended = 0

    try:
        if new_records:
            validated = validate_records(new_records)
            appended = append_records(validated)

        if not DATA_FILE.exists() or DATA_FILE.stat().st_size == 0:
            raise FileNotFoundError(f'Data file not found or empty: {DATA_FILE}')

        metrics = train_and_save()
        output = {'status': 'success', 'appended': appended, **metrics}
        print(json.dumps(output))
    except Exception as error:
        print(json.dumps({'status': 'error', 'message': str(error)}))
        sys.exit(1)


if __name__ == '__main__':
    main()
