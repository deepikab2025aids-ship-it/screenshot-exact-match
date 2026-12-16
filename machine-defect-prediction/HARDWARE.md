# Connecting real hardware (later)

The dashboard, database and model do not change. Only the input source does.

    simulator  --\
                  >--  AcquisitionManager  -->  Predictor  -->  SQLite  -->  API  -->  Dashboard
    ESP32 / Pi --/     (HTTP or MQTT)

## HTTP

On the PC (Command Prompt, in `backend`, virtual environment active):

    set SENSOR_MODE=hardware
    set HARDWARE_API_KEY=change-me
    python app.py --host 0.0.0.0

Allow Python through Windows Firewall for **private** networks. Test without a device:

    curl -X POST http://127.0.0.1:8000/api/hardware/readings -H "Content-Type: application/json" -H "X-API-Key: change-me" -d "{\"temperature\":55,\"vibration\":2.1,\"current\":11.8}"

See `hardware/esp32_example.ino` for the device side.

**Security:** `--host 0.0.0.0` makes the whole API reachable from your local network,
including Start, Stop, history and export. The API key protects only the hardware endpoint.
Use it on a trusted network only, never open the port to the internet.

## MQTT

    pip install -r requirements-mqtt.txt
    set SENSOR_MODE=hardware
    set MQTT_HOST=192.168.1.10
    set MQTT_TOPIC=machine/sensors
    python app.py

Publish JSON such as `{"temperature":55,"vibration":2.1,"current":11.8,"device_id":"esp32-01"}`.
You need an MQTT broker such as Mosquitto. The MQTT path has not been tested against a broker.

## Before trusting predictions on a real machine

The bundled model learned from **synthetic** data. Collect readings from your machine,
label them, and retrain:

    temperature,vibration,current,status
    48.2,1.9,10.4,HEALTHY
    76.0,4.8,17.2,WARNING
    94.1,9.3,24.8,DEFECT DETECTED

    python train_model.py --csv my_data.csv

Then restart the backend. Also adjust `THRESHOLDS` in `backend/config.py` to your motor's ratings.
