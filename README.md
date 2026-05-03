# AI Medicine Manager

An intelligent healthcare assistant project scaffold with a modular backend, React frontend, and Python ML layer.

## Structure

- `backend/` - Node.js + Express API, MongoDB integration, JWT authentication
- `frontend/` - React + Vite user interface
- `ml/` - Python machine learning models and preprocessing pipeline

## Setup Commands

### Backend
```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

### Frontend
```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

### ML
```bash
cd ml
python -m venv venv
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate
pip install -r requirements.txt
```

### Build or retrain the ML model
```bash
cd ml
python src/train_model.py
python src/retrain.py
```

## Local Test Flow
1. Start MongoDB locally, or point `backend/.env` to your MongoDB URI.
2. Start the backend service:
   - `cd backend && npm run dev`
3. Start the frontend:
   - `cd frontend && npm run dev`
4. Start the ML environment and verify the model:
   - `cd ml && python src/retrain.py`
   - `cd ml && python src/predict.py --json '{"delay_minutes": 10, "consistency_score": 0.95, "scheduled_hour": 9, "day_of_week": 2, "time_of_day": "morning", "side_effects": "none", "dosage": "50mg"}'`

## Environment Variables
See `.env.example` files in each layer.
