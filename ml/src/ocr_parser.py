import re
from pathlib import Path
from typing import Optional

try:
    from PIL import Image
except ImportError:
    Image = None

OCR_API_TEMPLATE = '''TEXT_EXTRACTION_PLACEHOLDER'''


def mock_ocr(image_path: str) -> str:
    """Mock OCR implementation for image-based prescriptions."""
    # In a production pipeline, replace this with an OCR API call, e.g. Tesseract or cloud OCR.
    # Example API-ready structure:
    #   payload = {'image': open(image_path, 'rb')}
    #   response = requests.post(OCR_ENDPOINT, files=payload, headers=headers)
    #   return response.json()['text']
    
    sample_text = '''Paracetamol 500mg 1-0-1 after food
Metformin 850mg 1-0-1 before food
Atorvastatin 10mg 0-0-1 at night
'''  # fallback sample data
    return sample_text


def extract_text_from_image(image_path: str, use_mock: bool = True) -> str:
    """Extract text from an image file. Use mock mode if OCR package not installed."""
    if use_mock or Image is None:
        return mock_ocr(image_path)

    image = Image.open(image_path)
    # You can replace the below example with Tesseract or other OCR engine.
    # return pytesseract.image_to_string(image)
    return mock_ocr(image_path)


def clean_prescription_text(raw_text: str) -> str:
    """Normalize OCR output for NLP extraction."""
    text = raw_text.strip()
    text = text.replace('\r', '\n')
    text = re.sub(r'\s+\n', '\n', text)
    text = re.sub(r'\n{2,}', '\n', text)
    text = text.lower()
    text = text.replace('–', '-').replace('—', '-')
    text = re.sub(r'[^a-z0-9\n\-\s/%.,]', ' ', text)
    text = re.sub(r'\s{2,}', ' ', text)
    return text.strip()


def parse_prescription_image(image_path: str, use_mock: bool = True) -> str:
    """Run OCR and clean the extracted prescription text."""
    raw_text = extract_text_from_image(image_path, use_mock=use_mock)
    cleaned_text = clean_prescription_text(raw_text)
    return cleaned_text
