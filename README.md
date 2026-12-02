# False Emergency Call Identification – MakeforMysore

A local hackathon prototype for AI-assisted emergency-call assessment. It includes a FastAPI backend, SQLite persistence, a TF-IDF + Logistic Regression text classifier trained on illustrative synthetic examples, an operator review workflow, analytics, and seven simulator scenarios.

## Safety and scope
- This is a demonstration prototype, not an operational emergency service.
- It is not connected to telephone networks, police, ambulance, fire services, or live caller GPS.
- Training examples are synthetic and do not establish real-world model accuracy.
- AI output is advisory only. It must never reject, disconnect, block, or deprioritize a caller.
- Urgency assessment is separate from possible-false-call classification.
- Do not upload real caller recordings or personal data.

## Run locally
Requires Python 3.10+.

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload
```

Open `frontend/index.html` in a browser. Keep the backend running at `http://127.0.0.1:8000`. If your browser blocks local fetches from file URLs, serve the frontend:

```bash
cd frontend
python -m http.server 5500
```

Then open `http://127.0.0.1:5500`.

API docs: http://127.0.0.1:8000/docs  
Health check: http://127.0.0.1:8000/api/health

## Main API
- `POST /api/analyze` – run advisory analysis without saving.
- `POST /api/calls` – analyze and persist a call.
- `GET /api/calls` – list recent calls.
- `GET /api/calls/{id}` – retrieve one call.
- `POST /api/operator-decision/{id}` – record human decision.
- `GET /api/analytics` – database-derived counts.
- `GET /api/audit-logs` – operator decision history.
- `GET /api/simulator/scenarios` – seven synthetic scenarios.

## Limitations / next steps
The current model uses a small synthetic text dataset for demonstration only. Before any real-world use, obtain governance approval and ethically sourced representative data; conduct independent validation across languages and caller conditions; calibrate probabilities; assess subgroup error rates; implement formal access control, encryption, retention, incident response, and security testing; and integrate with emergency systems only through authorized agencies.
