import csv
import io
import time

import pytest
from fastapi.testclient import TestClient

import config
from app import create_app
from prediction.predictor import Predictor
from prediction.trainer import train_and_save


@pytest.fixture(scope="session")
def model_path(tmp_path_factory):
    path = tmp_path_factory.mktemp("model") / "model.joblib"
    train_and_save(path)
    return path


def make_client(tmp_path, model_path, **kwargs):
    options = dict(db_path=tmp_path / "t.db", model_path=model_path,
                   mode="simulation", interval=0.05, auto_start=False)
    options.update(kwargs)
    return TestClient(create_app(**options))


def total(client):
    return client.get("/api/dashboard/stats").json()["total"]


@pytest.mark.parametrize("values,expected", [
    ((50, 2.0, 11), "HEALTHY"),
    ((45, 1.0, 8), "HEALTHY"),
    ((77, 3.0, 13), "WARNING"),
    ((55, 5.8, 13), "WARNING"),
    ((60, 3.0, 20.5), "WARNING"),
    ((95, 10, 26), "DEFECT DETECTED"),
    ((115, 2.0, 11), "DEFECT DETECTED"),
    ((50, 12, 11), "DEFECT DETECTED"),
    ((50, 2.0, 29), "DEFECT DETECTED"),
    ((80, 5.8, 20), "DEFECT DETECTED"),  # no sensor critical, but all raised together
])
def test_model_predictions(model_path, values, expected):
    result = Predictor(model_path).predict(*values)
    assert result["status"] == expected, result
    assert abs(sum(result["probabilities"].values()) - 100) < 0.3
    assert result["confidence"] == max(result["probabilities"].values())


def test_start_stop_restart(tmp_path, model_path):
    with make_client(tmp_path, model_path) as client:
        assert client.get("/api/sensors/latest").json()["reading"] is None
        assert client.get("/api/predictions/latest").json()["prediction"] is None
        assert client.post("/api/simulation/start").json()["changed"] is True
        assert client.post("/api/simulation/start").json()["changed"] is False  # no duplicate
        time.sleep(1)
        assert client.post("/api/simulation/stop").json()["running"] is False
        stopped = total(client)
        assert 10 <= stopped <= 22, stopped  # one thread only: about 1s / 0.05s
        time.sleep(0.4)
        assert total(client) == stopped
        client.post("/api/simulation/start")
        time.sleep(0.4)
        client.post("/api/simulation/stop")
        assert total(client) > stopped


def test_history_survives_restart(tmp_path, model_path):
    with make_client(tmp_path, model_path, auto_start=True) as client:
        time.sleep(0.4)
    with make_client(tmp_path, model_path) as client:
        assert total(client) > 0


def test_second_backend_is_refused(tmp_path, model_path):
    with make_client(tmp_path, model_path):
        with pytest.raises(RuntimeError, match="already running"):
            with make_client(tmp_path, model_path):
                pass


def test_history_filter_search_export(tmp_path, model_path):
    with make_client(tmp_path, model_path, interval=0.01, auto_start=True) as client:
        time.sleep(1.5)
        client.post("/api/simulation/stop")
        page = client.get("/api/sensors/history?page_size=5").json()
        assert len(page["items"]) == 5 and page["total"] > 5
        ids = [r["id"] for r in page["items"]]
        assert ids == sorted(ids, reverse=True)
        second = client.get("/api/sensors/history?page_size=5&page=2").json()
        assert second["items"][0]["id"] < ids[-1]

        healthy = client.get("/api/sensors/history", params={"status": "HEALTHY", "page_size": 200}).json()
        assert healthy["items"] and all(r["status"] == "HEALTHY" for r in healthy["items"])
        term = f'{page["items"][0]["temperature"]:.2f}'
        found = client.get("/api/sensors/history", params={"search": term}).json()
        assert found["total"] >= 1
        assert client.get("/api/sensors/history", params={"search": "%%%"}).json()["total"] == 0
        assert client.get("/api/sensors/history?status=BROKEN").status_code == 422

        stats = client.get("/api/dashboard/stats").json()
        assert stats["healthy"] + stats["warning"] + stats["defect"] == stats["total"]

        export = client.get("/api/reports/export")
        assert "attachment" in export.headers["content-disposition"]
        rows = list(csv.DictReader(io.StringIO(export.content.decode("utf-8-sig"))))
        assert len(rows) == stats["total"]

        latest = client.get("/api/predictions/latest").json()["prediction"]
        assert len(latest["analysis"]) == 3 and latest["indication"]


def test_hardware_mode(tmp_path, model_path, monkeypatch):
    payload = {"temperature": 55, "vibration": 2, "current": 11, "device_id": "=cmd"}
    with make_client(tmp_path, model_path, mode="hardware", auto_start=True) as client:
        time.sleep(0.3)
        assert total(client) == 0  # nothing is simulated in hardware mode
        response = client.post("/api/hardware/readings", json=payload)
        assert response.status_code == 201 and response.json()["status"] == "HEALTHY"
        assert client.post("/api/hardware/readings",
                           json={**payload, "current": 500}).status_code == 422
        cold = {**payload, "temperature": 18, "device_id": "esp32-01"}
        assert client.post("/api/hardware/readings", json=cold).status_code == 201
        assert ",'=cmd" in client.get("/api/reports/export").text
        client.post("/api/simulation/stop")
        assert client.post("/api/hardware/readings", json=payload).status_code == 409
        client.post("/api/simulation/start")
        monkeypatch.setattr(config, "HARDWARE_API_KEY", "secret")
        assert client.post("/api/hardware/readings", json=payload).status_code == 401
        assert client.post("/api/hardware/readings", json=payload,
                           headers={"X-API-Key": "secret"}).status_code == 201


def test_hardware_endpoint_rejected_in_simulation_mode(tmp_path, model_path):
    with make_client(tmp_path, model_path, auto_start=True) as client:
        response = client.post("/api/hardware/readings",
                               json={"temperature": 55, "vibration": 2, "current": 11})
        assert response.status_code == 409
