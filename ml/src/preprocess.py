import os
from pathlib import Path

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


def load_raw_dataset(data_path: str = None):
    if data_path is None:
        data_folder = Path(__file__).resolve().parents[1] / 'data'
    else:
        data_path = Path(data_path)
        if not data_path.exists():
            data_path = Path(__file__).resolve().parents[1] / data_path

        if data_path.is_dir():
            data_folder = data_path
        else:
            return pd.read_csv(data_path)

    file_path = data_folder / 'synthetic_adherence.csv'
    df = pd.read_csv(file_path)
    return df


def build_feature_pipeline():
    numeric_features = ['delay_minutes', 'consistency_score', 'scheduled_hour', 'day_of_week']
    categorical_features = ['time_of_day', 'side_effects', 'dosage']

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

    preprocessor = ColumnTransformer(
        [
            ('num', numeric_transformer, numeric_features),
            ('cat', categorical_transformer, categorical_features),
        ],
        remainder='passthrough',
    )

    pipeline = Pipeline(
        [
            ('preprocessor', preprocessor),
        ]
    )

    return pipeline


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['scheduled_for'] = pd.to_datetime(df['scheduled_for'])
    df['taken_at'] = pd.to_datetime(df['taken_at'])

    df['scheduled_hour'] = df['scheduled_for'].dt.hour
    df['day_of_week'] = df['scheduled_for'].dt.dayofweek
    df['is_weekend'] = df['scheduled_for'].dt.weekday >= 5
    df['late_flag'] = (df['delay_minutes'] > 30).astype(int)
    df['side_effects_flag'] = (df['side_effects'] != 'none').astype(int)
    df['schedule_count'] = df['schedule'].str.count(';') + 1

    df['delay_minutes'] = df['delay_minutes'].astype(float)
    df['consistency_score'] = df['consistency_score'].astype(float)

    return df


def load_and_prepare_data(data_path: str = None):
    df = load_raw_dataset(data_path)
    df = engineer_features(df)

    feature_columns = [
        'delay_minutes',
        'consistency_score',
        'scheduled_hour',
        'day_of_week',
        'time_of_day',
        'side_effects',
        'dosage',
    ]

    X = df[feature_columns]
    y = df['adherence']

    pipeline = build_feature_pipeline()
    X_prepared = pipeline.fit_transform(X)

    return X_prepared, y, pipeline
