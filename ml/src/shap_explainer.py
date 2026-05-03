import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Tuple

import joblib
import numpy as np
import pandas as pd
import shap

MODEL_FILE = Path(__file__).resolve().parents[1] / 'models' / 'time_series_model.pkl'
PIPELINE_FILE = Path(__file__).resolve().parents[1] / 'models' / 'time_series_pipeline.pkl'

FEATURE_COLUMNS = [
    'prev_adherence_mean',
    'prev_delay_mean',
    'prev_delay_std',
    'prev_side_effects_count',
    'prev_missed_count',
    'prev_consistency_mean',
    'time_since_last_dose_hours',
    'dosage_value',
    'schedule_count',
    'scheduled_hour',
    'day_of_week',
    'is_weekend',
    'time_of_day',
    'side_effects',
]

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


def load_payload(file_path: Path = None) -> List[Dict[str, Any]]:
    if file_path:
        with file_path.open('r', encoding='utf-8') as handle:
            data = json.load(handle)
    else:
        data = json.load(sys.stdin)

    if isinstance(data, dict):
        return [data]
    if isinstance(data, list):
        return data
    raise ValueError('Input payload must be a JSON object or array of objects')


def create_feature_dataframe(payload: List[Dict[str, Any]]) -> pd.DataFrame:
    df = pd.DataFrame(payload)
    missing = [col for col in FEATURE_COLUMNS if col not in df.columns]
    if missing:
        raise ValueError(f'Missing required feature columns: {missing}')

    return df[FEATURE_COLUMNS].copy()


def load_model_and_pipeline(model_path: Path = MODEL_FILE, pipeline_path: Path = PIPELINE_FILE):
    model = joblib.load(model_path)
    pipeline = joblib.load(pipeline_path)
    return model, pipeline


def get_feature_names(pipeline) -> List[str]:
    preprocessor = pipeline.named_steps['preprocessor']
    return preprocessor.get_feature_names_out().tolist()


def get_shap_values(model, pipeline, df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray, List[str]]:
    X = pipeline.transform(df)
    if hasattr(model, 'predict_proba'):
        task = 'classification'
    else:
        task = 'regression'

    if hasattr(model, 'coef_'):
        explainer = shap.LinearExplainer(model, X, feature_dependence='independent')
    else:
        explainer = shap.TreeExplainer(model)

    shap_values = explainer.shap_values(X)
    if isinstance(shap_values, list):
        shap_values = shap_values[1]

    return X, shap_values, get_feature_names(pipeline)


def summarize_feature_importance(shap_values: np.ndarray, feature_names: List[str]) -> List[Dict[str, Any]]:
    mean_importance = np.abs(shap_values).mean(axis=0)
    importance_pairs = sorted(
        zip(feature_names, mean_importance), key=lambda pair: pair[1], reverse=True
    )
    return [{'feature': name, 'importance': float(value)} for name, value in importance_pairs]


def explain_instance(shap_values: np.ndarray, feature_names: List[str], df: pd.DataFrame, probability: float) -> Dict[str, Any]:
    row_values = shap_values[0]
    importance_order = np.argsort(-np.abs(row_values))[:4]

    contributions = []
    for idx in importance_order:
        contributions.append(
            {
                'feature': feature_names[idx],
                'impact': float(row_values[idx]),
                'value': df.iloc[0, idx] if idx < df.shape[1] else None,
            }
        )

    explanation_phrases = []
    for contribution in contributions:
        feature = contribution['feature']
        effect = contribution['impact']
        if effect > 0:
            polarity = 'increases risk due to'
        else:
            polarity = 'reduces risk because of'
        label = feature.replace('prev_', '').replace('_', ' ')
        explanation_phrases.append(f"{polarity} {label}")

    human_explanation = ' and '.join(explanation_phrases[:2])
    if probability >= 0.66:
        prefix = 'High risk predicted due to'
    elif probability >= 0.33:
        prefix = 'Medium risk predicted due to'
    else:
        prefix = 'Low risk predicted with'

    return {
        'probability': float(probability),
        'risk_category': risk_category(probability),
        'human_explanation': f"{prefix} {human_explanation}.",
        'contributions': contributions,
    }


def predict_explanation(payload: List[Dict[str, Any]]) -> Dict[str, Any]:
    model, pipeline = load_model_and_pipeline()
    df = create_feature_dataframe(payload)
    X, shap_values, feature_names = get_shap_values(model, pipeline, df)
    probabilities = model.predict_proba(X)[:, 1]

    explanations = []
    for index, probability in enumerate(probabilities):
        row_shap = shap_values[index : index + 1]
        explanations.append(explain_instance(row_shap, feature_names, df.iloc[[index]], probability))

    importance = summarize_feature_importance(shap_values, feature_names)
    return {
        'explanations': explanations if len(explanations) > 1 else explanations[0],
        'feature_importance': importance[:10],
    }


def parse_args():
    parser = argparse.ArgumentParser(description='Explain model predictions using SHAP.')
    parser.add_argument('--input-file', type=str, help='JSON file with input features')
    return parser.parse_args()


def main():
    args = parse_args()
    payload = load_payload(Path(args.input_file) if args.input_file else None)
    explanation = predict_explanation(payload)
    print(json.dumps(explanation, indent=2))


if __name__ == '__main__':
    main()
