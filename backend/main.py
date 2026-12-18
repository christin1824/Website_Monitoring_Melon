import os
import json
import shutil
from pathlib import Path
from dotenv import load_dotenv
from supabase import Client, create_client
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from datetime import datetime
from typing import List, Optional

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY") or os.getenv("VITE_SUPABASE_PUBLISHABLE_KEY")
if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError("SUPABASE_URL dan SUPABASE_KEY harus diatur di backend/.env")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

app = FastAPI(title="API Monitoring Melon Hidroponik + Supabase")

IMAGES_DIR = BASE_DIR / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)
TABEL_SENSOR = "sensor_logs"
vision_logs: List[dict] = [
    {"waktu": "06:00", "total_daun": 15, "daun_baru": 0},
    {"waktu": "09:00", "total_daun": 17, "daun_baru": 2},
    {"waktu": "12:00", "total_daun": 18, "daun_baru": 1},
]

# Izinkan akses dari Frontend React
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/images", StaticFiles(directory=str(IMAGES_DIR)), name="images")

# --- MODEL DATA ---
class EdgeVisionPayload(BaseModel):
    timestamp: Optional[str] = None
    total_daun: Optional[int] = None
    boxes: Optional[List[List[float]]] = None
    daun_baru: Optional[int] = 0
    confidence_avg: Optional[float] = 0.0
    image_url: Optional[str] = None

class SensorIoTPayload(BaseModel):
    timestamp: Optional[str] = None
    device_id: str
    ph: float
    ec: float
    ppm: int
    suhu: float
    kelembapan: float

def get_latest_local_image_url() -> Optional[str]:
    valid_ext = {".jpg", ".jpeg", ".png", ".webp"}
    files = [
        f for f in IMAGES_DIR.iterdir()
        if f.is_file() and f.suffix.lower() in valid_ext
    ]
    if not files:
        return None
    latest_file = max(files, key=lambda f: f.stat().st_mtime)
    mtime = int(latest_file.stat().st_mtime)
    return f"http://localhost:8000/images/{latest_file.name}?v={mtime}"


def load_legacy_leaf_count() -> Optional[int]:
    candidates = [
        BASE_DIR / "data_daun_lama.json",
        BASE_DIR.parents[1] / "data_daun_lama.json",
    ]
    json_path = next((path for path in candidates if path.is_file()), None)
    if json_path is None:
        return None

    with json_path.open("r", encoding="utf-8") as file:
        boxes = json.load(file)
    return len(boxes) if isinstance(boxes, list) else None


legacy_leaf_count = load_legacy_leaf_count()
if legacy_leaf_count is not None:
    previous_total = vision_logs[-1]["total_daun"]
    vision_logs.append({
        "waktu": "15:00",
        "total_daun": legacy_leaf_count,
        "daun_baru": max(0, legacy_leaf_count - previous_total),
        "image_url": get_latest_local_image_url(),
    })


def format_waktu(row: dict) -> str:
    if row.get("waktu"):
        return str(row["waktu"])
    timestamp = row.get("recorded_at") or row.get("created_at")
    if timestamp:
        try:
            dt = datetime.fromisoformat(str(timestamp).replace("Z", "+00:00"))
        except ValueError:
            return str(timestamp)[:16]
        return dt.astimezone().strftime("%H:%M")
    return "-"


def parse_recorded_at(timestamp: Optional[str]) -> str:
    if not timestamp:
        return datetime.now().astimezone().isoformat()
    try:
        return datetime.fromisoformat(timestamp.replace("Z", "+00:00")).isoformat()
    except ValueError:
        try:
            time_value = datetime.strptime(timestamp, "%H:%M").time()
        except ValueError as exc:
            raise HTTPException(
                status_code=422,
                detail="timestamp harus berupa ISO 8601 atau HH:MM",
            ) from exc
        now = datetime.now().astimezone()
        return datetime.combine(now.date(), time_value, tzinfo=now.tzinfo).isoformat()


# --- ENDPOINT 1: MENERIMA DATA EDGE CONTROLLER (YOLOv8) ---
@app.post("/api/vision")
def receive_vision_data(data: EdgeVisionPayload):
    waktu = data.timestamp or datetime.now().strftime("%H:%M")

    if data.boxes is not None:
        total = len(data.boxes)
    elif data.total_daun is not None:
        total = data.total_daun
    else:
        raise HTTPException(status_code=422, detail="Kirim total_daun atau array boxes")

    prev_total = vision_logs[-1]["total_daun"] if vision_logs else total
    daun_baru = data.daun_baru if data.daun_baru else max(0, total - prev_total)
    payload = {
        "waktu": waktu,
        "total_daun": total,
        "daun_baru": daun_baru,
        "confidence_avg": data.confidence_avg,
        "image_url": data.image_url or get_latest_local_image_url(),
    }
    vision_logs.append(payload)
    return {"status": "success", "source": "Edge Controller", "data": payload}


@app.post("/api/vision/upload")
async def upload_vision_result(
    image: UploadFile = File(...),
    boxes_json: Optional[str] = Form(None),
    total_daun: Optional[int] = Form(None),
    daun_baru: Optional[int] = Form(None),
    timestamp: Optional[str] = Form(None),
):
    waktu = timestamp or datetime.now().strftime("%H:%M")

    if boxes_json is not None:
        try:
            boxes = json.loads(boxes_json)
        except json.JSONDecodeError as exc:
            raise HTTPException(status_code=400, detail="boxes_json harus berupa JSON yang valid") from exc
        if not isinstance(boxes, list):
            raise HTTPException(status_code=400, detail="boxes_json harus berupa array")
        total = len(boxes)
    elif total_daun is not None:
        total = total_daun
    else:
        total = vision_logs[-1]["total_daun"] if vision_logs else 0

    ext = Path(image.filename or "").suffix.lower() or ".jpg"
    if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
        raise HTTPException(status_code=400, detail="Format gambar harus JPG, JPEG, PNG, atau WEBP")

    saved_filename = f"prediksi_{datetime.now().strftime('%Y%m%d_%H%M%S_%f')}{ext}"
    saved_path = IMAGES_DIR / saved_filename
    with open(saved_path, "wb") as buffer:
        shutil.copyfileobj(image.file, buffer)

    prev_total = vision_logs[-1]["total_daun"] if vision_logs else total
    jumlah_daun_baru = (
        daun_baru if daun_baru is not None else max(0, total - prev_total)
    )
    img_url = get_latest_local_image_url()

    payload = {
        "waktu": waktu,
        "total_daun": total,
        "daun_baru": jumlah_daun_baru,
        "image_url": img_url,
    }
    vision_logs.append(payload)
    return {"status": "success", "data": payload}


# --- ENDPOINT 2: MENERIMA DATA SENSOR IoT (ESP32) ---
@app.post("/api/sensor")
def receive_sensor_data(data: SensorIoTPayload):
    payload = {
        "device_id": data.device_id,
        "ph": data.ph,
        "ec_ms_cm": data.ec,
        "ppm": data.ppm,
        "air_temp_c": data.suhu,
        "air_humidity_pct": data.kelembapan,
        "recorded_at": parse_recorded_at(data.timestamp),
    }
    res = supabase.table(TABEL_SENSOR).insert(payload).execute()
    return {"status": "success", "source": "Sensor IoT", "data": res.data[0]}

# --- ENDPOINT 3: DATA TERPADU & ANALISIS INDIKATOR PRUNING ---
@app.get("/api/dashboard")
def get_dashboard_data():
    vision_history = vision_logs[-15:]
    if not vision_history:
        vision_history = [{
            "waktu": "-",
            "total_daun": 0,
            "daun_baru": 0,
            "image_url": get_latest_local_image_url(),
        }]

    s_res = (
        supabase.table(TABEL_SENSOR)
        .select("*")
        .order("id", desc=True)
        .limit(15)
        .execute()
    )
    raw_sensor = list(reversed(s_res.data)) if s_res.data else []

    sensor_history = []
    for row in raw_sensor:
        ec = row.get("ec")
        if ec is None:
            ec = row.get("ec_ms_cm", 0)
        suhu = row.get("suhu")
        if suhu is None:
            suhu = row.get("air_temp_c")
        if suhu is None:
            suhu = row.get("temperature", 0)
        kelembapan = row.get("kelembapan")
        if kelembapan is None:
            kelembapan = row.get("air_humidity_pct")
        if kelembapan is None:
            kelembapan = row.get("humidity", 0)
        sensor_history.append({
            "waktu": format_waktu(row),
            "ph": row.get("ph", 0),
            "ec": ec,
            "ppm": row.get("ppm", 0),
            "suhu": suhu,
            "kelembapan": kelembapan,
        })

    if not sensor_history:
        sensor_history = [{
            "waktu": "-",
            "ph": 0,
            "ec": 0,
            "ppm": 0,
            "suhu": 0,
            "kelembapan": 0,
        }]

    latest_vision = dict(vision_history[-1])
    local_img = get_latest_local_image_url()
    if not latest_vision.get("image_url") and local_img:
        latest_vision["image_url"] = local_img

    latest_sensor = sensor_history[-1]
    jumlah_daun = latest_vision["total_daun"]
    ec_val = latest_sensor["ec"]
    ph_val = latest_sensor["ph"]

    BATAS_PRUNING = 45
    TARGET_MAKSIMAL_DAUN = 30
    estimasi_pangkas = max(0, jumlah_daun - TARGET_MAKSIMAL_DAUN)

    if not vision_logs:
        pruning_status = {
            "waktunya_pruning": False,
            "level": "MENUNGGU DATA DAUN",
            "judul": "Data daun belum tersedia",
            "pesan": "Integrasi Edge Vision belum diaktifkan. Indikator pruning akan muncul setelah data jumlah daun diterima.",
            "estimasi_pangkas": 0,
            "warna": "monitoring"
        }
    elif jumlah_daun >= BATAS_PRUNING and (1.5 <= ec_val <= 2.4) and (5.5 <= ph_val <= 6.5):
        pruning_status = {
            "waktunya_pruning": True,
            "level": "REKOMENDASI PEMANGKASAN",
            "judul": f"Waktunya Pruning (Pangkas ±{estimasi_pangkas} Helai)",
            "pesan": f"Total daun mencapai {jumlah_daun} helai dengan serapan nutrisi stabil (EC {ec_val} mS/cm, pH {ph_val}). Pangkas sekitar {estimasi_pangkas} helai daun tua bagian bawah atau tunas air agar tersisa maksimal {TARGET_MAKSIMAL_DAUN} helai produktif.",
            "estimasi_pangkas": estimasi_pangkas,
            "warna": "pruning"
        }
    elif jumlah_daun >= BATAS_PRUNING:
        pruning_status = {
            "waktunya_pruning": True,
            "level": "PERHATIAN NUTRISI & PRUNING",
            "judul": f"Siap Pruning ±{estimasi_pangkas} Helai (Cek Nutrisi)",
            "pesan": f"Jumlah daun sudah {jumlah_daun} helai (melebihi ambang 45 helai), namun pH ({ph_val}) atau EC ({ec_val}) sedikit bergeser. Stabilkan nutrisi sebelum memangkas hingga tersisa {TARGET_MAKSIMAL_DAUN} helai.",
            "estimasi_pangkas": estimasi_pangkas,
            "warna": "caution"
        }
    elif jumlah_daun >= TARGET_MAKSIMAL_DAUN:
        pruning_status = {
            "waktunya_pruning": False,
            "level": "PEMELIHARAAN KANOPI",
            "judul": "Pantau Pertumbuhan Menuju Pruning",
            "pesan": f"Daun saat ini {jumlah_daun} helai (kurang {BATAS_PRUNING - jumlah_daun} helai lagi menuju ambang pemangkasan 45 helai). Pertahankan kestabilan EC dan pH.",
            "estimasi_pangkas": 0,
            "warna": "monitoring"
        }
    else:
        pruning_status = {
            "waktunya_pruning": False,
            "level": "FASE VEGETATIF AKTIF",
            "judul": "Belum Perlu Pruning",
            "pesan": f"Jumlah daun saat ini {jumlah_daun} helai (masih dalam batas 30 daun produktif). Fokuskan pada pemantauan laju penambahan daun.",
            "estimasi_pangkas": 0,
            "warna": "normal"
        }

    return {
        "latest_vision": latest_vision,
        "latest_sensor": latest_sensor,
        "vision_history": vision_history,
        "sensor_history": sensor_history,
        "pruning_indicator": pruning_status
    }