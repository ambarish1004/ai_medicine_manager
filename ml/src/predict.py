import argparse
import json
import sys
from pathlib import Path

import joblib
import pandas as pd

MODEL_FILE = Path(__file__).resolve().parents[1] / 'models' / 'model.pkl'
PIPELINE_FILE = Path(__file__).resolve().parents[1] / 'models' / 'scaler.pkl'

RISK_THRESHOLDS = {
    'low': 0.33,
    'medium': 0.66,
}


def risk_category(score: float) -> str:
    if score <= RISK_THRESHOLDS['low']:
        return 'Low'
    if score <= RISK_THRESHOLDS['medium']:
        return 'Medium'
    return 'High'


def parse_args():
    parser = argparse.ArgumentParser(description='Predict adherence risk from user medication data.')
    parser.add_argument('--json', action='store_true', help='Read JSON payload from stdin')
    parser.add_argument('--input-file', type=str, help='Path to JSON input file')
    return parser.parse_args()


def load_payload(args):
    if args.input_file:
        with open(args.input_file, 'r', encoding='utf-8') as handle:
            return json.load(handle)

    if args.json:
        raw = sys.stdin.read()
        try:
            return json.loads(raw)
        except json.JSONDecodeError as error:
            raise ValueError(f'Invalid JSON payload: {error}')

    raise ValueError('No input payload provided')


def prepare_dataframe(payload):
    if isinstance(payload, dict):
        payload = [payload]

    df = pd.DataFrame(payload)
    required_columns = ['delay_minutes', 'consistency_score', 'scheduled_hour', 'day_of_week', 'time_of_day', 'side_effects', 'dosage']
    missing = [col for col in required_columns if col not in df.columns]
    if missing:
        raise ValueError(f'Missing required feature columns: {missing}')
    return df[required_columns]


def main():
    args = parse_args()
    payload = load_payload(args)
    features = prepare_dataframe(payload)

    model = joblib.load(MODEL_FILE)
    pipeline = joblib.load(PIPELINE_FILE)

    X = pipeline.transform(features)
    probabilities = model.predict_proba(X)[:, 1]

    results = []
    for prob in probabilities:
        results.append({'probability': float(prob), 'risk_category': risk_category(prob)})

    if len(results) == 1:
        print(json.dumps(results[0]))
    else:
        print(json.dumps(results))


if __name__ == '__main__':
    main()
