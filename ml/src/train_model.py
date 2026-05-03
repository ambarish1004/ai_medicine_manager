import joblib
import numpy as np
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from preprocess import load_and_prepare_data

MODEL_PATH = 'models/model.pkl'
SCALER_PATH = 'models/scaler.pkl'
LOGISTIC_MODEL_PATH = 'models/logistic_model.pkl'
RF_MODEL_PATH = 'models/random_forest_model.pkl'

RISK_THRESHOLDS = {
    'low': 0.33,
    'medium': 0.66,
}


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
    report = classification_report(y_test, y_pred, digits=3)
    cm = confusion_matrix(y_test, y_pred)

    print(f'=== Evaluation: {label} ===')
    print(f'ROC AUC: {auc:.4f}')
    print('Confusion Matrix:')
    print(cm)
    print('Classification Report:')
    print(report)
    print()
    return auc, y_prob


def main():
    X, y, pipeline = load_and_prepare_data(Path(__file__).resolve().parents[1] / 'data')

    # Model target: 1 = adherence risk (non-adherent), 0 = adherent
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
    print(f'Selected best model: {best_label}\n')

    joblib.dump(best_model, MODEL_PATH)
    joblib.dump(pipeline, SCALER_PATH)
    joblib.dump(logistic, LOGISTIC_MODEL_PATH)
    joblib.dump(rf, RF_MODEL_PATH)

    print(f'Saved best model to {MODEL_PATH}')
    print(f'Saved preprocessing pipeline to {SCALER_PATH}')
    print(f'Also saved logistic model to {LOGISTIC_MODEL_PATH} and random forest to {RF_MODEL_PATH}')

    sample_probs = logistic_probs if best_model is logistic else rf_probs
    sample_categories = [risk_category(p) for p in sample_probs[:5]]
    print('Sample probability scores and risk categories (first 5):')
    for prob, category in zip(sample_probs[:5], sample_categories):
        print(f'  prob={prob:.4f}, risk={category}')


if __name__ == '__main__':
    main()
