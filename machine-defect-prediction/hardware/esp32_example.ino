/*
  ESP32 -> Machine Defect Prediction backend (HTTP, hardware mode).

  Fill in the three read...() functions for YOUR sensors (DS18B20 temperature,
  ACS758 current and MPU6050 vibration). They return NAN until implemented, and
  nothing is sent while any value is NAN, so no made-up data reaches the dashboard.
  Convert MPU6050 acceleration into RMS velocity (mm/s) before returning it.
  BTS7960 is a motor driver; this telemetry example does not command the motor.
*/
#include <WiFi.h>
#include <HTTPClient.h>

const char* WIFI_SSID = "your-wifi";
const char* WIFI_PASS = "your-password";
const char* SERVER_URL = "http://192.168.1.10:8000/api/hardware/readings";  // your PC's IP
const char* API_KEY = "change-me";  // same value as HARDWARE_API_KEY on the PC

float readTemperatureC() { return NAN; }  // DS18B20, degrees Celsius
float readVibrationMmS() { return NAN; }  // MPU6050-derived RMS velocity, mm/s
float readCurrentA()     { return NAN; }  // ACS758, RMS amps

void setup() {
  Serial.begin(115200);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void loop() {
  float t = readTemperatureC(), v = readVibrationMmS(), c = readCurrentA();
  if (WiFi.status() == WL_CONNECTED && !isnan(t) && !isnan(v) && !isnan(c)) {
    HTTPClient http;
    http.begin(SERVER_URL);
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-API-Key", API_KEY);
    char body[160];
    snprintf(body, sizeof(body),
             "{\"temperature\":%.2f,\"vibration\":%.2f,\"current\":%.2f,\"device_id\":\"esp32-01\"}", t, v, c);
    Serial.println(http.POST(body));  // 201 = stored
    http.end();
  }
  delay(2000);
}
