import re
from typing import Dict, List, Optional

try:
    import spacy
    SPACY_AVAILABLE = True
except ImportError:
    SPACY_AVAILABLE = False

DOSAGE_PATTERN = re.compile(r'(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|tabs?|tablets?|caps?|capsules?))')
FREQUENCY_PATTERN = re.compile(
    r'((?:\d+[-:]\d+[-:]\d+)|(?:once daily|twice daily|three times daily|1-0-1|1/0/1|1\s*\+\s*0\s*\+\s*1)|(?:bid|tid|qd|od))',
    re.IGNORECASE,
)
FOOD_PATTERN = re.compile(r'\b(after food|before food|with food|without food|empty stomach)\b', re.IGNORECASE)
MEDICINE_LINE_PATTERN = re.compile(r'([a-z][a-z0-9\s/\-]{2,}?)(?:\s+|\s*,\s*)(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|tabs?|tablets?|caps?|capsules?))?\s*(.*)', re.IGNORECASE)


def normalize_frequency(raw_frequency: str) -> str:
    if not raw_frequency:
        return 'unknown'

    normalized = raw_frequency.lower().strip()
    normalized = normalized.replace(' ', '')
    normalized = normalized.replace(':', '-').replace('/', '-')

    if normalized in {'1-0-1', '101'}:
        return 'morning and night'
    if normalized in {'1-1-1', '111'}:
        return 'morning, afternoon and night'
    if normalized in {'0-1-0', '010'}:
        return 'afternoon only'
    if normalized in {'bid', 'twicedaily', 'twice daily'}:
        return 'twice daily'
    if normalized in {'tid', 'thricedaily', 'three times daily'}:
        return 'three times daily'
    if normalized in {'od', 'qd', 'once daily', 'once daily'}:
        return 'once daily'
    return raw_frequency.lower().strip()


def normalize_dosage(raw_dosage: Optional[str]) -> Optional[str]:
    if not raw_dosage:
        return None
    return raw_dosage.replace(' ', '').lower()


def normalize_frequency_text(raw_text: Optional[str]) -> Optional[str]:
    if not raw_text:
        return None
    if FOOD_PATTERN.search(raw_text):
        return FOOD_PATTERN.search(raw_text).group(1).lower()
    frequency_match = FREQUENCY_PATTERN.search(raw_text)
    if frequency_match:
        return normalize_frequency(frequency_match.group(1))
    return raw_text.strip().lower()


def parse_line(line: str) -> Dict[str, Optional[str]]:
    line = line.strip()
    if not line:
        return {'medicine_name': None, 'dosage': None, 'frequency': None, 'notes': None}

    dosage_match = DOSAGE_PATTERN.search(line)
    dosage = normalize_dosage(dosage_match.group(1)) if dosage_match else None

    frequency_match = FREQUENCY_PATTERN.search(line)
    food_match = FOOD_PATTERN.search(line)
    frequency = None
    note = None

    if frequency_match:
        frequency = normalize_frequency(frequency_match.group(1))
    elif food_match:
        frequency = food_match.group(1).lower()

    if dosage_match:
        line = line[:dosage_match.start()] + line[dosage_match.end():]

    if frequency:
        line = line.replace(frequency_match.group(1), '') if frequency_match else line
        if food_match:
            line = line.replace(food_match.group(1), '')

    name_match = re.match(r'([a-z][a-z0-9\s/\-]{2,})', line.strip())
    medicine_name = name_match.group(1).strip() if name_match else None

    if food_match and not frequency:
        note = food_match.group(1).lower()

    return {
        'medicine_name': medicine_name,
        'dosage': dosage,
        'frequency': frequency,
        'notes': note,
    }


def extract_prescription_entities(prescription_text: str) -> List[Dict[str, Optional[str]]]:
    lines = [line.strip() for line in prescription_text.split('\n') if line.strip()]
    entities = []

    if SPACY_AVAILABLE:
        try:
            nlp = spacy.load('en_core_web_sm')
        except Exception:
            nlp = None
    else:
        nlp = None

    for line in lines:
        parsed = parse_line(line)

        if nlp and not parsed['medicine_name']:
            doc = nlp(line)
            med_tokens = [token.text for token in doc if token.ent_type_ in {'DRUG', 'PRODUCT', 'MEDICATION'}]
            if med_tokens:
                parsed['medicine_name'] = ' '.join(med_tokens)

        if not parsed['frequency']:
            if 'after food' in line:
                parsed['frequency'] = 'after food'
            elif 'before food' in line:
                parsed['frequency'] = 'before food'

        entities.append(parsed)

    return entities


def summarize_entities(entities: List[Dict[str, Optional[str]]]) -> List[Dict[str, Optional[str]]]:
    return [entity for entity in entities if entity['medicine_name'] or entity['dosage'] or entity['frequency']]


def parse_prescription_text(prescription_text: str) -> List[Dict[str, Optional[str]]]:
    entities = extract_prescription_entities(prescription_text)
    return summarize_entities(entities)


if __name__ == '__main__':
    sample = '''Paracetamol 500mg 1-0-1 after food
Metformin 850 mg 1-0-1 before food
Aspirin 75mg 0-0-1
'''
    print(parse_prescription_text(sample))
