# Digital twin integration notes

The original React/Vite dashboard, FastAPI service, SQLite history, trained
Random Forest bundle, and ESP32 example remain in this folder. The Lovable
dashboard is a separate TanStack frontend that consumes the same FastAPI
`/api` endpoints; model inference and hardware ingest remain in Python.

## Connect the dashboard

1. Start the FastAPI service from `backend/` with the supplied instructions in
   `README.md`.
2. In the digital-twin dashboard, choose **Connect API** and enter the service
   origin, for example `http://localhost:8000` for a local development setup.
   The dashboard checks `/api/health` before it saves the address in this
   browser.
3. If the dashboard is hosted on another origin, set `FRONTEND_ORIGINS` on the
   API to a comma-separated allowlist containing that dashboard's exact origin.
   For example, include the current Lovable preview origin and the eventual
   published origin. Do not use a wildcard for a private sensor service.

The dashboard polls the supplied sensor, history, prediction, statistics and
monitoring-status endpoints. CSV export stays on the FastAPI report endpoint.
The FastAPI CORS configuration exposes the filename header for browser
downloads.

## Hardware mode

Run the API with `SENSOR_MODE=hardware`, configure `HARDWARE_API_KEY`, and use
the matching key in the ESP32 sketch. Set `AUTO_START=false` if you want to
explicitly start accepting readings from the dashboard. The sketch's sensor
read functions intentionally return `NAN` until real sensor drivers and
calibration are implemented; no sample values are sent. MPU6050 acceleration
must be converted to RMS velocity in mm/s before it is sent. BTS7960 is a
driver, not a sensor, and this telemetry app does not control it.

The existing API reports a source such as `http`, `mqtt`, or `simulation` and
does not currently report RPM or individual sensor link states. The dashboard
labels the overall stream source, leaves absent readings blank, and uses
**DEMO RPM** for shaft animation unless a hardware reading later includes an
RPM value. The shaft animation is visual-only.

## Model limitation

The included Random Forest bundle was trained and evaluated with synthetic
data. Its held-out accuracy describes that synthetic dataset, not validated
real-world failure performance. Retrain it with labelled readings from the
target machine before treating predictions as operationally validated.