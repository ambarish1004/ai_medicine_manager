import csv
import random
from datetime import datetime, timedelta
from pathlib import Path

import pandas as pd

OUTPUT_FILE = Path(__file__).resolve().parents[1] / 'data' / 'synthetic_adherence.csv'

TIME_OF_DAY_SCHEDULE = {
    'morning': 8,
    'afternoon': 13,
    'evening': 19,
    'night': 22,
}

MEDICINES = [
    'Atorvastatin',
    'Metformin',
    'Lisinopril',
    'Levothyroxine',
    'Amlodipine',
    'Omeprazole',
    'Simvastatin',
    'Albuterol',
    'Gabapentin',
    'Hydrochlorothiazide',
]

SIDE_EFFECTS = [
    'none',
    'nausea',
    'dizziness',
    'headache',
    'fatigue',
    'dry mouth',
    'rash',
]


def simulate_user_profiles(num_users):
    profiles = []
    for user_index in range(num_users):
        base_adherence = random.uniform(0.7, 0.95)
        consistency_bias = random.uniform(0.8, 1.0)
        profiles.append({
            'user_id': f'user_{user_index + 1:03d}',
            'base_adherence': base_adherence,
            'consistency_bias': consistency_bias,
        })
    return profiles


def choose_medications():
    num_medicines = random.randint(1, 4)
    return random.sample(MEDICINES, num_medicines)


def schedule_for_medicine():
    schedule_count = random.randint(1, 3)
    return random.sample(list(TIME_OF_DAY_SCHEDULE.keys()), schedule_count)


def simulate_adherence_records(user_profile, start_date, end_date):
    records = []
    medications = choose_medications()
    for medicine_name in medications:
        dosage = f"{random.choice([5, 10, 20, 50, 100])}mg"
        schedule = schedule_for_medicine()
        current_date = start_date
        adherence_history = []

        while current_date <= end_date:
            for time_slot in schedule:
                scheduled_for = datetime(
                    current_date.year,
                    current_date.month,
                    current_date.day,
                    TIME_OF_DAY_SCHEDULE[time_slot],
                    random.choice([0, 5, 10]),
                )

                delay_mean = random.uniform(5, 40)
                delay_std = random.uniform(5, 20)
                delay_minutes = max(0, int(random.gauss(delay_mean, delay_std)))
                side_effect_chance = random.uniform(0, 1)
                side_effects = 'none' if side_effect_chance > 0.28 else random.choice(SIDE_EFFECTS[1:])

                adherence_probability = user_profile['base_adherence']
                adherence_probability *= 1.0 if time_slot in ['morning', 'evening'] else 0.95
                adherence_probability *= 0.9 if side_effects != 'none' else 1.0
                adherence_probability *= user_profile['consistency_bias']

                adherence = 1 if random.random() < adherence_probability else 0
                if adherence == 0:
                    delay_minutes += random.randint(30, 120)

                taken_at = scheduled_for + timedelta(minutes=delay_minutes)
                if adherence == 0 and random.random() < 0.25:
                    taken_at = scheduled_for + timedelta(hours=random.randint(3, 12), minutes=random.randint(0, 59))
                    delay_minutes = int((taken_at - scheduled_for).total_seconds() / 60)

                adherence_history.append(adherence)
                consistency_score = round(sum(adherence_history[-14:]) / min(len(adherence_history), 14), 3)

                records.append(
                    {
                        'user_id': user_profile['user_id'],
                        'medicine_name': medicine_name,
                        'dosage': dosage,
                        'schedule': ';'.join(schedule),
                        'scheduled_for': scheduled_for.isoformat(),
                        'taken_at': taken_at.isoformat(),
                        'time_of_day': time_slot,
                        'delay_minutes': delay_minutes,
                        'adherence': adherence,
                        'side_effects': side_effects,
                        'consistency_score': consistency_score,
                    }
                )
            current_date += timedelta(days=1)
    return records


def generate_synthetic_dataset(num_users=25, days=30):
    start_date = datetime.now().date() - timedelta(days=days - 1)
    end_date = datetime.now().date()
    users = simulate_user_profiles(num_users)

    all_records = []
    for user in users:
        records = simulate_adherence_records(user, start_date, end_date)
        all_records.extend(records)

    df = pd.DataFrame(all_records)
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)

    OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(OUTPUT_FILE, index=False)
    print(f'Generated synthetic dataset with {len(df)} rows at {OUTPUT_FILE}')


if __name__ == '__main__':
    generate_synthetic_dataset(num_users=30, days=60)
