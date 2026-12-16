"""Human-readable explanation shown next to the ML result (rule based, advisory)."""
from config import THRESHOLDS


def sensor_analysis(values: dict) -> list:
    result = []
    for name, limits in THRESHOLDS.items():
        value = values[name]
        if value >= limits["critical"]:
            level, note = "critical", f"Above critical limit ({limits['critical']:g} {limits['unit']})"
        elif value >= limits["warning"]:
            level, note = "warning", f"Above warning limit ({limits['warning']:g} {limits['unit']})"
        else:
            level, note = "normal", "Within normal range"
        result.append({"sensor": name, "value": value, "unit": limits["unit"],
                       "level": level, "message": note})
    return result


def defect_indication(status: str, analysis: list) -> str:
    high = {a["sensor"] for a in analysis if a["level"] != "normal"}
    if status == "HEALTHY":
        if high:
            return "Model rates the machine healthy, but keep watching: " + ", ".join(sorted(high)) + " raised."
        return "No defect indicated. Machine is operating normally."
    if {"temperature", "vibration", "current"} <= high:
        if any(a["level"] == "critical" for a in analysis):
            return "Possible mechanical jam or severe overload: check the drive train and load."
        return "All three sensors are raised together: check load, bearings and cooling."
    if {"temperature", "vibration"} <= high:
        return "Possible bearing wear or lubrication failure."
    if {"temperature", "current"} <= high:
        return "Possible electrical overload or motor winding stress."
    if {"vibration", "current"} <= high:
        return "Possible rotor obstruction or coupling fault."
    if "temperature" in high:
        return "Possible overheating: check cooling, airflow and lubrication."
    if "vibration" in high:
        return "Possible imbalance, misalignment or loose mounting."
    if "current" in high:
        return "Possible overload or power supply problem."
    return "No sensor is above its warning limit, but the model sees a risky combination: inspect soon."
