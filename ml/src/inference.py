import os
import joblib
import pandas as pd
from preprocess import load_and_prepare_data

MODEL_PATH = os.getenv('MODEL_OUTPUT_PATH', './models/model.joblib')

class PredictService:
    def __init__(self, model_path=MODEL_PATH):
        self.model = joblib.load(model_path)

    def predict(self, payload):
        df = pd.DataFrame([payload])
        return self.model.predict(df).tolist()

if __name__ == '__main__':
    payload = {}
    service = PredictService()
    print(service.predict(payload))
