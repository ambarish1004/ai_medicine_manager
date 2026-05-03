import os
from pathlib import Path
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from preprocess import load_and_prepare_data

MODEL_PATH = os.getenv('MODEL_OUTPUT_PATH', './models/model.joblib')
DEFAULT_DATA_PATH = Path(__file__).resolve().parents[1] / 'data'

if __name__ == '__main__':
    data_path = Path(os.getenv('DATA_PATH', str(DEFAULT_DATA_PATH)))
    X, y, pipeline = load_and_prepare_data(data_path)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=float(os.getenv('TEST_SIZE', 0.2)), random_state=int(os.getenv('RANDOM_STATE', 42))
    )

    model = RandomForestClassifier(n_estimators=200, random_state=int(os.getenv('RANDOM_STATE', 42)))
    model.fit(X_train, y_train)

    joblib.dump(model, MODEL_PATH)
    print(f'Model trained and saved to {MODEL_PATH}')
