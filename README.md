# Travel Sentinel AI — Expo Mobile App

An Expo + React Native mobile app prototype for your **Travel Sentinel AI** AI/IoT road-safety system.

This app is designed to connect to your **ESP32-CAM hardware by IP address**, read sensor data from `/data`, show a dynamic safety dashboard, display map markers for accidents / potholes / traffic / rule violations, run an AI-style risk prediction engine, provide an AI chatbot, support cloud sync, and prototype AR dashcam/navigation UI.

> Current version: hackathon/research-ready prototype. The AI logic is implemented as sensor-fusion heuristics with clear upgrade points for TensorFlow Lite, server vision models, routing SDKs, and push notifications.

---

## Included features

### Hardware IP connection panel
- Enter ESP32-CAM URL/IP such as `http://192.168.4.1` or `http://192.168.1.45`.
- Test hardware connection.
- Poll `/data` continuously.
- Trigger `/capture`.
- Show `/stream` camera preview when available.

### AI risk prediction
The app calculates a live 0–100 risk score using:
- MPU6050 acceleration and gyroscope values
- GPS speed, coordinates, heading and satellite count
- LDR day/night condition
- SOS button status
- camera AI labels from hardware or future model
- nearby road events from local/cloud store
- weather context

### Mapbox intelligence
- Native Mapbox map using `@rnmapbox/maps`.
- Streets, satellite, hybrid and Mapbox traffic/navigation style modes.
- Vehicle marker with current AI risk.
- Pothole / road damage / accident / traffic / wrong-way / rule-violation markers.
- Pothole and traffic heatmap layers.
- Weather polygon overlay and current weather card.
- Same-road alert filtering.
- In-app Mapbox Directions route preview using `driving-traffic`.
- Mark road damage as rectified/resolved to erase from active map.
- Simulated marker buttons for testing before hardware/AI model is ready.

### AR + dashcam + on-device object detection
- Phone camera preview.
- AR-style overlay showing risk, speed, heading and AI labels.
- Dashcam recording controls.
- Live on-device object detection (TensorFlow.js + coco-ssd, in a WebView) — no backend, no ESP32-CAM required, video never leaves the phone. See "Object detection" below.
- ESP32-CAM stream/capture evidence preview.

### Object detection (on-device)
- Runs entirely on the phone — TensorFlow.js + `coco-ssd` inside a
  `react-native-webview`, no backend call per frame, no ESP32-CAM needed.
- Same working structure as a standalone browser-based detector page
  (`<video>` + `<canvas>`, `getUserMedia`, boxes drawn every frame),
  restyled to the app theme and bridged to React Native via `postMessage`.
- Feeds a small client-side heuristic layer (proximity/overlap/count flags)
  that used to run on the backend.
- See the "Object detection" section below for file-by-file details.

### Cloud-ready design
- Optional Supabase sync for road events and hardware readings.
- Local demo mode works without cloud keys.
- Road-damage confirmation workflow supports repeated detections from multiple vehicles.

### Same-road user network
- Privacy toggle for anonymized location sharing.
- Same-road alerts for accidents, potholes and traffic.
- Permission-based communication concept.

### AI chatbot
- Project-aware chatbot answers questions about setup, pins, risk, cloud, map, AR and weather.
- Can later be replaced with a hosted LLM API.

---

## Project structure

```txt
travel-sentinel-ai-expo/
  App.tsx
  package.json
  app.json
  .env.example
  src/
    components/       reusable UI cards, buttons, event cards, LiveObjectDetector (WebView detector)
    hooks/            main app controller and polling logic
    screens/          dashboard, map, camera, chatbot, community, settings
    services/         hardware client, AI risk engine, weather, cloud, chatbot,
                       objectDetectorHtml + objectDetection (on-device detection)
    utils/            geo helpers
    constants.ts      demo data and defaults
    theme.ts          dynamic dark UI theme
    types.ts          TypeScript models
  backend/
    main.py           FastAPI app — crime-rate / area-safety API only
    crime_rate_db.py  self-contained SQLite crime-rate database
    crime_rate_routes.py
  docs/
    supabase_schema.sql
    hardware_api_contract.md
    crime_rate_and_incident_api.md   crime-rate API + on-device detection breakdown
    project_questions.md
```

---

## How to run

### 1. Install Node.js
Use Node.js LTS.

### 2. Install dependencies

```bash
cd travel-sentinel-ai-expo
npm install
```

If Expo asks for exact SDK-compatible versions, run:

```bash
npx expo install @rnmapbox/maps expo-camera expo-location expo-file-system @react-native-async-storage/async-storage
```

### 3. Add Mapbox token

Create a Mapbox public access token and add it to `.env`:

```env
EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.your_mapbox_public_access_token
```

### 4. Start with an Expo development build

Mapbox is a native module, so normal Expo Go is not enough. Use a development build:

```bash
npx expo run:android
# or
npx expo run:ios
```

You can also use EAS Build for a dev client/APK.

> For the best map/camera behavior, test on a real Android phone. Keep the phone and ESP32-CAM on the same Wi‑Fi network, or connect to the ESP32-CAM access point.

---

## ESP32-CAM firmware endpoints expected

The app expects your hardware to expose:

| Endpoint | Purpose |
|---|---|
| `/status` | health, uptime, Wi‑Fi RSSI, battery if available |
| `/data` | JSON sensor data from MPU6050, GPS, LDR, SOS, camera labels |
| `/capture` | single image capture |
| `/stream` | live MJPEG stream |

Recommended `/data` response:

```json
{
  "timestamp": "2026-07-17T13:00:00Z",
  "mpu": { "ax": 0.1, "ay": 0.0, "az": 9.8, "gx": 1.2, "gy": 0.4, "gz": 0.2 },
  "gps": { "latitude": 13.0827, "longitude": 80.2707, "speedKmph": 42, "satellites": 8, "hdop": 1.1, "course": 24 },
  "ldr": { "raw": 640, "label": "normal" },
  "sos": false,
  "camera": { "aiLabels": ["clear_lane"], "lastImageUrl": "http://192.168.4.1/capture" }
}
```

More details are in `docs/hardware_api_contract.md`.

---

## Object detection details

Live object detection runs **entirely on the phone**, inside the app —
there is no backend call per frame and no ESP32-CAM required for it.

- `src/services/objectDetectorHtml.ts` builds a small HTML page that runs
  TensorFlow.js + the `coco-ssd` model in a WebView (the same working
  structure as a standalone browser-based detector: `<video>` + `<canvas>`,
  `getUserMedia`, boxes drawn every frame), styled to match the app.
- `src/components/LiveObjectDetector.tsx` wraps that page in a
  `react-native-webview` `<WebView>`. Mounting it starts the camera + model;
  unmounting stops both. Each frame's detections are forwarded up to React
  Native via `postMessage`.
- `src/services/objectDetection.ts` holds the shared `LiveDetection`/
  `HeuristicFlag` types and `computeHeuristicFlags()`, a pure client-side,
  geometry-only heuristic layer (person/vehicle box overlap, pedestrian
  count, vehicle density) — a caution hint, not a trained
  violation/violence classifier.
- Used in the **AR Cam** tab's "Live detection" toggle
  (`src/screens/CameraAIScreen.tsx`) and the **Live Intelligence** tab's
  "Streaming detections" panel (`src/screens/LiveIntelligenceScreen.tsx`).

The model is coco-ssd's general 80-class COCO set (`person`, `car`,
`truck`, `bus`, `motorcycle`, `bicycle`, etc.), not a custom pothole model —
pothole/road-damage events still come from the sensor risk engine
(`src/services/aiEngine.ts`) and the manual test buttons. See
`docs/crime_rate_and_incident_api.md` for the full breakdown, including how
to swap in a different/custom TF.js model later.

Run `npx expo install react-native-webview` (or `npm install`) after
pulling this update so the new dependency is installed.

## Backend (crime-rate / area-safety only)

`/backend` is a small FastAPI app (`backend/main.py`) that now serves
**only** the crime-rate / area-safety API (`/crime-rate/*`), backed by a
self-contained SQLite database (`backend/crime_rate_db.py` — no setup, no
external DB). It used to also run a YOLO object-detection pipeline; that
has been removed (see "Object detection details" above). Point the app's
"Backend base URL" (Hardware tab) at wherever you run this if you want
live area-safety lookups instead of the offline demo profile — it's
optional, the app works without it.

```bash
cd backend
python -m pip install -r requirements.txt
python main.py
```

## Optional Supabase cloud setup

1. Create a Supabase project.
2. Open SQL editor.
3. Run `docs/supabase_schema.sql`.
4. Copy `.env.example` to `.env`.
5. Add Supabase keys plus your Mapbox token:

```env
EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.your_mapbox_public_access_token
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-key
```

6. Restart Expo/dev build.

Without these keys, the app runs in local demo mode.

---

## Important production notes

For a real-world release, add:
- Push notifications using Expo Notifications or Firebase Cloud Messaging.
- Mapbox Navigation SDK or Mapbox Directions + custom AR overlay for production turn-by-turn navigation.
- A custom/fine-tuned TF.js model (swapped into `objectDetectorHtml.ts`) for pothole, crash, lane, one-way, signal and rule-violation detection — the current on-device model is a general 80-class detector, not trained on those classes.
- Cloud functions for marker clustering, auto-expiry, spam prevention and road-authority verification.
- Privacy, encryption, evidence retention policy and user consent flows.
- Safety disclaimers: the system supports awareness but must not replace emergency services or responsible driving.

---

## Suggested next development steps

1. Flash ESP32-CAM firmware with the expected `/data`, `/status`, `/capture`, `/stream` endpoints.
2. Test local app connection with your hardware IP.
3. Connect Supabase and verify events upload.
4. Add push notifications for same-road accident alerts.
5. Train/plug in camera AI model.
6. Add Mapbox Navigation SDK / route-matching for true AR turn-by-turn guidance.
