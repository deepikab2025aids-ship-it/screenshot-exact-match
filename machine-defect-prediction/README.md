# Machine Defect Prediction and Monitoring System

React dashboard + FastAPI backend + scikit-learn Random Forest + SQLite.
Sensor readings are simulated every 2 seconds. No hardware is needed.

## Requirements (Windows)

- Python 3.10 or newer: https://www.python.org/downloads/ (tick **Add python.exe to PATH**)
- Node.js 20 LTS or newer: https://nodejs.org/

## Easy way

Extract the zip, then:

1. Double-click `setup.bat` (first time only, needs internet).
2. Double-click `start.bat`. Two windows open and the browser shows http://localhost:5173

To quit, close both windows.

## Manual commands (Command Prompt)

Terminal 1, backend:

    cd machine-defect-prediction\backend
    python -m venv venv
    venv\Scripts\activate.bat
    python -m pip install --upgrade pip
    pip install -r requirements.txt
    python train_model.py
    python app.py

Terminal 2, frontend:

    cd machine-defect-prediction\frontend
    npm ci
    npm run dev

Open http://localhost:5173. API documentation: http://127.0.0.1:8000/docs

Next time only `venv\Scripts\activate.bat` + `python app.py`, and `npm run dev`.

## Tests

    cd backend
    venv\Scripts\activate.bat
    pip install -r requirements-dev.txt
    python -m pytest -q

## Folder structure

    backend/
      app.py               API server and wiring
      config.py            ranges, thresholds, settings
      train_model.py       (re)train the model
      instance_lock.py     blocks a second simulator
      simulation/          INPUT: simulator, hardware (MQTT), start/stop manager
      prediction/          ML: dataset, trainer, predictor, sensor analysis
      models/              saved model
      database/            SQLite access (sensor_history.db is created here)
      routes/              one file per API group
      tests/
    frontend/src/
      pages/  components/  charts/  services/  styles/  App.jsx  main.jsx
    hardware/              ESP32 example

## API

| Method | Path | Purpose |
|---|---|---|
| GET | /api/sensors/latest | newest and previous reading, thresholds |
| GET | /api/sensors/history | `page`, `page_size`, `status`, `search` |
| GET | /api/predictions/latest | status, confidence, analysis, model info |
| GET | /api/dashboard/stats | counts, percentages, averages, maximums |
| POST | /api/simulation/start, /stop | control |
| GET | /api/simulation/status | state |
| GET | /api/reports/export | CSV download |
| POST | /api/hardware/readings | hardware mode input (see HARDWARE.md) |

## How the prediction works

A Random Forest (`predict` and `predict_proba`) takes temperature, vibration and current.
Confidence is the probability of the predicted class. Health score = P(healthy) + half of P(warning).

The training data is synthetic: it is labelled by a noisy rule that combines the three sensors
(`backend/prediction/dataset.py`). So the test accuracy (about 97%) shows the model learned
that rule, **not** that it predicts real machine failures. Retrain with real data for that.
The per-sensor analysis and "possible defect" text are simple rules shown beside the model output.

## Settings (environment variables)

`INTERVAL_SECONDS` (2), `AUTO_START` (true), `SENSOR_MODE` (simulation or hardware).

## Troubleshooting

- **"Backend offline" on the page:** the backend window is closed or showed an error.
- **"Another backend is already running":** close the other backend window.
- **Port 5173 or 8000 in use:** close the program using it (often an older copy of this app).
- **PowerShell blocks activation:** use Command Prompt, as above.
- **Reset history:** stop the backend and delete `backend\database\sensor_history.db*`.
