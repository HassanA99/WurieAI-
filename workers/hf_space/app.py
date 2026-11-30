import base64
import hmac
import io
import os
import tempfile
import threading
import wave
from functools import lru_cache
import numpy as np
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

try:
    import torch
    torch.set_num_threads(int(os.environ.get("OMP_NUM_THREADS", "2")))
except Exception:
    pass

app = FastAPI(title="WurieAI Free CPU Audio Worker")

TTS_REPO = os.environ.get("WURIE_TTS_REPO", "Pullo-Africa-Protagonist/Fula-Multilingual-VITS")
STT_REPO = os.environ.get("WURIE_STT_REPO", "Pullo-Africa-Protagonist/krio-STT-16bit-merged")
WORKER_SECRET = os.environ.get("WURIE_WORKER_SECRET", "")

_tts_ready = False
_stt_ready = False


class STTRequest(BaseModel):
    base64Audio: str
    mimeType: str = "audio/webm"
    languageHint: str | None = None


class TTSRequest(BaseModel):
    text: str
    language: str | None = None
    voice: str | None = None


def verify_secret(authorization: str | None):
    if not WORKER_SECRET:
        return
    expected = f"Bearer {WORKER_SECRET}"
    if not authorization or not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized worker call")


@lru_cache(maxsize=1)
def get_tts_pipeline():
    global _tts_ready
    from transformers import pipeline
    pipe = pipeline("text-to-speech", model=TTS_REPO, device=-1)
    _tts_ready = True
    return pipe


@lru_cache(maxsize=1)
def get_stt_pipeline():
    global _stt_ready
    from transformers import pipeline
    pipe = pipeline("automatic-speech-recognition", model=STT_REPO, device=-1)
    _stt_ready = True
    return pipe


def _preload_models_background():
    if os.environ.get("WURIE_PRELOAD_MODELS", "1") == "0":
        return
    try:
        get_tts_pipeline()
    except Exception as exc:
        print(f"[WurieAI HF Worker] TTS preload warning: {exc}")
    try:
        get_stt_pipeline()
    except Exception as exc:
        print(f"[WurieAI HF Worker] STT preload warning: {exc}")


@app.on_event("startup")
def start_background_warmup():
    threading.Thread(target=_preload_models_background, daemon=True).start()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "ready": bool(_tts_ready or _stt_ready),
        "tts_ready": _tts_ready,
        "stt_ready": _stt_ready,
        "tts_model": TTS_REPO,
        "stt_model": STT_REPO,
    }


@app.post("/tts")
def synthesize(req: TTSRequest, authorization: str | None = Header(default=None)):
    verify_secret(authorization)
    text = req.text.strip()[:800]
    if not text:
        raise HTTPException(status_code=400, detail="Text is required")

    pipe = get_tts_pipeline()
    out = pipe(text)
    audio = np.asarray(out["audio"]).squeeze()
    sr = int(out.get("sampling_rate", 16000))

    pcm16 = (np.clip(audio, -1.0, 1.0) * 32767.0).astype(np.int16)
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm16.tobytes())

    return {
        "base64Wav": base64.b64encode(buf.getvalue()).decode("ascii"),
        "mimeType": "audio/wav",
        "model": TTS_REPO,
    }


@app.post("/stt")
def transcribe(req: STTRequest, authorization: str | None = Header(default=None)):
    verify_secret(authorization)
    if not req.base64Audio:
        raise HTTPException(status_code=400, detail="base64Audio is required")

    audio_bytes = base64.b64decode(req.base64Audio)
    if len(audio_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio exceeds 10 MB limit")
    pipe = get_stt_pipeline()
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=True) as tmp:
        tmp.write(audio_bytes)
        tmp.flush()
        result = pipe(tmp.name)

    return {
        "text": result.get("text", "").strip(),
        "model": STT_REPO,
    }
