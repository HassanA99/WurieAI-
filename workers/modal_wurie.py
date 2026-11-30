"""
Modal Serverless GPU Worker for WurieAI (`Pullo-Africa-Protagonist` models)
Deploy with:
  pip install modal
  modal setup
  modal deploy workers/modal_wurie.py
"""

import base64
import hmac
import io
import os
import tempfile
import wave
from fastapi import Header, HTTPException
import modal

app = modal.App("wurie-custom-models")

gpu_image = (
    modal.Image.debian_slim(python_version="3.11")
    .apt_install("ffmpeg", "libsndfile1")
    .pip_install(
        "torch>=2.4.0",
        "transformers>=4.48.0",
        "accelerate>=0.34.0",
        "snac>=1.2.1",
        "soundfile",
        "numpy",
        "fastapi[standard]",
        "huggingface_hub",
    )
)

STT_MODEL_ID = os.environ.get("WURIE_STT_REPO", "Pullo-Africa-Protagonist/krio-STT-16bit-merged")
TTS_MODEL_ID = os.environ.get("WURIE_TTS_REPO", "Pullo-Africa-Protagonist/WurieTTS26")
LLM_MODEL_ID = os.environ.get("WURIE_LLM_REPO", "Pullo-Africa-Protagonist/Wurie3n")
WORKER_SECRET = os.environ.get("WURIE_WORKER_SECRET", "")


def verify_worker_secret(authorization: str | None):
    if not WORKER_SECRET:
        return
    expected = f"Bearer {WORKER_SECRET}"
    if not authorization or not hmac.compare_digest(authorization, expected):
        raise HTTPException(status_code=401, detail="Unauthorized worker call")


@app.cls(image=gpu_image, gpu="T4", scaledown_window=120, timeout=180)
class WurieSTTWorker:
    @modal.enter()
    def load(self):
        import torch
        from transformers import pipeline

        device = 0 if torch.cuda.is_available() else -1
        self.pipe = pipeline(
            "automatic-speech-recognition",
            model=STT_MODEL_ID,
            device=device,
            torch_dtype=torch.float16 if device == 0 else torch.float32,
        )

    @modal.fastapi_endpoint(method="POST")
    def stt(self, payload: dict, authorization: str | None = Header(default=None)):
        verify_worker_secret(authorization)
        b64 = payload.get("base64Audio", "")
        if not b64:
            return {"error": "Missing base64Audio"}

        audio_bytes = base64.b64decode(b64)
        if len(audio_bytes) > 10 * 1024 * 1024:
            raise HTTPException(status_code=413, detail="Audio exceeds 10 MB limit")
        with tempfile.NamedTemporaryFile(suffix=".webm", delete=True) as tmp:
            tmp.write(audio_bytes)
            tmp.flush()
            result = self.pipe(tmp.name)

        return {
            "text": result.get("text", "").strip(),
            "model": STT_MODEL_ID,
        }


@app.cls(image=gpu_image, gpu="L4", scaledown_window=120, timeout=180)
class WurieOrpheusTTSWorker:
    @modal.enter()
    def load(self):
        import torch
        from snac import SNAC
        from transformers import AutoModelForCausalLM, AutoTokenizer

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.tokenizer = AutoTokenizer.from_pretrained(TTS_MODEL_ID)
        self.model = AutoModelForCausalLM.from_pretrained(
            TTS_MODEL_ID,
            torch_dtype=torch.bfloat16 if self.device == "cuda" else torch.float32,
            device_map="auto",
        )
        self.snac = SNAC.from_pretrained("hubertsiuzdak/snac_24khz").to(self.device)

    def _decode_snac_to_wav_b64(self, generated_ids):
        import numpy as np
        import torch

        # Orpheus audio token protocol: token_to_find=128257, end=128258, offset=128266
        start_tok = 128257
        end_tok = 128258
        offset = 128266

        ids = generated_ids[0].tolist()
        if start_tok in ids:
            ids = ids[ids.index(start_tok) + 1 :]
        if end_tok in ids:
            ids = ids[: ids.index(end_tok)]

        audio_tokens = [t - offset for t in ids if t >= offset]
        frame_count = len(audio_tokens) // 7
        if frame_count == 0:
            raise ValueError("No audio tokens generated")

        trimmed = audio_tokens[: frame_count * 7]
        codes_0, codes_1, codes_2 = [], [], []
        for i in range(frame_count):
            base = i * 7
            codes_0.append(trimmed[base])
            codes_1.append(trimmed[base + 1] - 4096)
            codes_1.append(trimmed[base + 4] - 4096 * 4)
            codes_2.append(trimmed[base + 2] - 4096 * 2)
            codes_2.append(trimmed[base + 3] - 4096 * 3)
            codes_2.append(trimmed[base + 5] - 4096 * 5)
            codes_2.append(trimmed[base + 6] - 4096 * 6)

        layers = [
            torch.tensor(codes_0, device=self.device).unsqueeze(0).clamp(0, 4095),
            torch.tensor(codes_1, device=self.device).unsqueeze(0).clamp(0, 4095),
            torch.tensor(codes_2, device=self.device).unsqueeze(0).clamp(0, 4095),
        ]
        with torch.no_grad():
            audio_hat = self.snac.decode(layers).squeeze().cpu().numpy()

        pcm16 = (np.clip(audio_hat, -1.0, 1.0) * 32767.0).astype(np.int16)
        buf = io.BytesIO()
        with wave.open(buf, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(24000)
            wf.writeframes(pcm16.tobytes())
        return base64.b64encode(buf.getvalue()).decode("ascii")

    @modal.fastapi_endpoint(method="POST")
    def tts(self, payload: dict, authorization: str | None = Header(default=None)):
        import torch

        verify_worker_secret(authorization)
        text = str(payload.get("text", "")).strip()[:1200]
        voice = str(payload.get("voice", "tara")).strip()[:32]
        if not text:
            return {"error": "Missing text"}

        prompt = f"{voice}: {text}"
        input_ids = self.tokenizer(prompt, return_tensors="pt").input_ids.to(self.device)
        start_id = torch.tensor([[128259]], dtype=torch.int64, device=self.device)
        end_ids = torch.tensor([[128009, 128260]], dtype=torch.int64, device=self.device)
        full_ids = torch.cat([start_id, input_ids, end_ids], dim=1)

        with torch.no_grad():
            outputs = self.model.generate(
                input_ids=full_ids,
                max_new_tokens=1200,
                do_sample=True,
                temperature=0.6,
                top_p=0.95,
                repetition_penalty=1.1,
                eos_token_id=128258,
            )

        wav_b64 = self._decode_snac_to_wav_b64(outputs[:, full_ids.shape[1] :])
        return {
            "base64Wav": wav_b64,
            "mimeType": "audio/wav",
            "model": TTS_MODEL_ID,
        }


@app.cls(image=gpu_image, gpu="L4", scaledown_window=120, timeout=180)
class WurieLLMWorker:
    @modal.enter()
    def load(self):
        import torch
        from transformers import AutoModelForCausalLM, AutoTokenizer

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.tokenizer = AutoTokenizer.from_pretrained(LLM_MODEL_ID)
        self.model = AutoModelForCausalLM.from_pretrained(
            LLM_MODEL_ID,
            torch_dtype=torch.bfloat16 if self.device == "cuda" else torch.float32,
            device_map="auto",
        )

    @modal.fastapi_endpoint(method="POST")
    def chat(self, payload: dict, authorization: str | None = Header(default=None)):
        import torch

        verify_worker_secret(authorization)
        messages = payload.get("messages", [])
        if not messages or not isinstance(messages, list):
            return {"error": "Missing messages"}
        messages = messages[-12:]

        if hasattr(self.tokenizer, "apply_chat_template"):
            prompt_text = self.tokenizer.apply_chat_template(
                messages, tokenize=False, add_generation_prompt=True
            )
        else:
            prompt_text = "\n".join(
                f"{m.get('role', 'user')}: {m.get('content', '')}" for m in messages
            )

        max_new_tokens = max(1, min(1024, int(payload.get("max_tokens", 768))))
        temperature = max(0.05, min(1.5, float(payload.get("temperature", 0.5))))
        inputs = self.tokenizer(prompt_text, return_tensors="pt").to(self.device)
        with torch.no_grad():
            out = self.model.generate(
                **inputs,
                max_new_tokens=max_new_tokens,
                do_sample=True,
                temperature=temperature,
            )
        reply = self.tokenizer.decode(
            out[0][inputs["input_ids"].shape[1] :], skip_special_tokens=True
        ).strip()

        return {
            "id": "chatcmpl-wurie3n",
            "object": "chat.completion",
            "model": LLM_MODEL_ID,
            "choices": [
                {
                    "index": 0,
                    "message": {"role": "assistant", "content": reply},
                    "finish_reason": "stop",
                }
            ],
        }
