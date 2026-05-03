import joblib
from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

DATA_FILE = Path(__file__).resolve().parents[1] / 'data' / 'synthetic_adherence.csv'
FEATURE_CSV = Path(__file__).resolve().parents[1] / 'data' / 'time_series_features.csv'
MODEL_FILE = Path(__file__).resolve().parents[1] / 'models' / 'time_series_model.pkl'
PIPELINE_FILE = Path(__file__).resolve().parents[1] / 'models' / 'time_series_pipeline.pkl'
LOGISTIC_FILE = Path(__file__).resolve().parents[1] / 'models' / 'time_series_logistic.pkl'
RF_FILE = Path(__file__).resolve().parents[1] / 'models' / 'time_series_random_forest.pkl'

WINDOW_SIZE = 5


def parse_dosage_value(dosage):
    try:
        return float(''.join(ch for ch in str(dosage) if ch.isdigit() or ch == '.'))
    except ValueError:
        return np.nan


def build_time_series_features(df: pd.DataFrame, window_size: int = WINDOW_SIZE) -> pd.DataFrame:
    df = df.copy()
    df['scheduled_for'] = pd.to_datetime(df['scheduled_for'])
    df['taken_at'] = pd.to_datetime(df['taken_at'])
    df['dosage_value'] = df['dosage'].apply(parse_dosage_value)
    df['schedule_count'] = df['schedule'].fillna('').apply(lambda x: len(str(x).split(';')))
    df['side_effects_flag'] = (df['side_effects'] != 'none').astype(int)
    df['scheduled_hour'] = df['scheduled_for'].dt.hour
    df['day_of_week'] = df['scheduled_for'].dt.dayofweek
    df['is_weekend'] = (df['day_of_week'] >= 5).astype(int)

    groups = []
    for (user_id, medicine_name), group in df.groupby(['user_id', 'medicine_name'], sort=False):
        group = group.sort_values('scheduled_for').copy()
        group['prev_adherence_mean'] = group['adherence'].shift(1).rolling(window=window_size, min_periods=1).mean()
        group['prev_delay_mean'] = group['delay_minutes'].shift(1).rolling(window=window_size, min_periods=1).mean()
        group['prev_delay_std'] = group['delay_minutes'].shift(1).rolling(window=window_size, min_periods=1).std().fillna(0)
        group['prev_side_effects_count'] = group['side_effects_flag'].shift(1).rolling(window=window_size, min_periods=1).sum()
        group['prev_missed_count'] = group['adherence'].shift(1).rolling(window=window_size, min_periods=1).apply(lambda x: np.sum(x == 0), raw=True)
        group['prev_consistency_mean'] = group['consistency_score'].shift(1).rolling(window=window_size, min_periods=1).mean()
        group['time_since_last_dose_hours'] = group['scheduled_for'].diff().dt.total_seconds().div(3600).fillna(window_size * 24)
        group['next_adherence'] = group['adherence'].shift(-1)
        groups.append(group)

    feature_df = pd.concat(groups, ignore_index=True)
    feature_df = feature_df.loc[feature_df['next_adherence'].notna()].reset_index(drop=True)
    feature_df = feature_df.dropna(subset=['prev_adherence_mean', 'prev_delay_mean', 'prev_consistency_mean'])
    feature_df.to_csv(FEATURE_CSV, index=False)
    return feature_df


def build_pipeline():
    numeric_features = [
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
    ]
    categorical_features = ['time_of_day', 'side_effects']

    numeric_transformer = Pipeline(
        [
            ('scaler', StandardScaler()),
        ]
    )

    categorical_transformer = Pipeline(
        [
            ('onehot', OneHotEncoder(handle_unknown='ignore', sparse_output=False)),
        ]
    )

    transformer = ColumnTransformer(
        [
            ('num', numeric_transformer, numeric_features),
            ('cat', categorical_transformer, categorical_features),
        ],
        remainder='drop',
    )

    return transformer


def train_model():
    df = pd.read_csv(DATA_FILE)
    feature_df = build_time_series_features(df)

    X = feature_df[
        [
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
    ]
    y = feature_df['next_adherence'].astype(int)

    pipeline = Pipeline(
        [
            ('preprocessor', build_pipeline()),
        ]
    )
    X_transformed = pipeline.fit_transform(X)

    X_train, X_test, y_train, y_test = train_test_split(
        X_transformed, y, test_size=0.2, random_state=42, stratify=y
    )

    logistic = LogisticRegression(max_iter=1000, class_weight='balanced', random_state=42)
    rf = RandomForestClassifier(n_estimators=200, class_weight='balanced', random_state=42)

    logistic.fit(X_train, y_train)
    rf.fit(X_train, y_train)

    logistic_probs = logistic.predict_proba(X_test)[:, 1]
    rf_probs = rf.predict_proba(X_test)[:, 1]

    logistic_auc = roc_auc_score(y_test, logistic_probs)
    rf_auc = roc_auc_score(y_test, rf_probs)

    print('=== Time-Series Model Evaluation ===')
    print(f'Logistic Regression ROC AUC: {logistic_auc:.4f}')
    print(f'Random Forest ROC AUC: {rf_auc:.4f}')
    print('\nRandom Forest classification report:')
    print(classification_report(y_test, rf.predict(X_test), digits=3))
    print('Random Forest confusion matrix:')
    print(confusion_matrix(y_test, rf.predict(X_test)))

    best_model = rf if rf_auc >= logistic_auc else logistic
    model_file = MODEL_FILE

    Path(MODEL_FILE).parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(best_model, model_file)
    joblib.dump(pipeline, PIPELINE_FILE)
    joblib.dump(logistic, LOGISTIC_FILE)
    joblib.dump(rf, RF_FILE)

    print(f'Best model saved to {model_file}')
    print(f'Feature pipeline saved to {PIPELINE_FILE}')
    print(f'Additional artifacts saved: {LOGISTIC_FILE}, {RF_FILE}')

    return feature_df, best_model, pipeline


def predict_next_adherence(payload, pipeline=None, model=None):
    if pipeline is None or model is None:
        pipeline = joblib.load(PIPELINE_FILE)
        model = joblib.load(MODEL_FILE)

    if isinstance(payload, dict):
        payload = [payload]

    df = pd.DataFrame(payload)
    missing = [
        col
        for col in [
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
        if col not in df.columns
    ]
    if missing:
        raise ValueError(f'Missing required feature columns: {missing}')

    X = df[
        [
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
    ]
    X_prepared = pipeline.transform(X)
    probabilities = model.predict_proba(X_prepared)[:, 1]
    return [
        {
            'probability': float(prob),
            'risk_category': 'Low' if prob <= 0.33 else 'Medium' if prob <= 0.66 else 'High',
        }
        for prob in probabilities
    ]


if __name__ == '__main__':
    train_model()
