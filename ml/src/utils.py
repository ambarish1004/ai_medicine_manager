import os
from pathlib import Path


def ensure_directories():
    base_dir = Path(__file__).resolve().parents[1]
    data_path = os.getenv('DATA_PATH', str(base_dir / 'data'))
    model_path = os.getenv('MODEL_OUTPUT_PATH', str(base_dir / 'models'))
    os.makedirs(data_path, exist_ok=True)
    os.makedirs(model_path, exist_ok=True)
