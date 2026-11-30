# WurieAI Custom Model Workers (`Pullo-Africa-Protagonist`)

Deploy your fine-tuned Hugging Face checkpoints at **$0/month** during beta and connect them directly to WurieAI (`server/ai.ts`).

---

## Option 1: Free Forever CPU Worker — Hugging Face Docker Space (`$0/mo`)

Best for lightweight checkpoints:
- **`Pullo-Africa-Protagonist/Fula-Multilingual-VITS`** (Pular TTS, ~100M params)
- **`Pullo-Africa-Protagonist/krio-STT-16bit-merged`** (Whisper ASR, lazy-loaded on CPU)

### Steps
1. Create a new Space on Hugging Face (`huggingface.co/new-space`):
   - **SDK:** `Docker` (Blank template)
   - **Hardware:** `CPU basic · 2 vCPU · 16 GB · FREE`
2. Upload the 3 files inside `workers/hf_space/` (`Dockerfile`, `requirements.txt`, `app.py`) to your Space repo.
3. Wait ~3 minutes for the Space to build (`Running`).
4. Copy your Space URL (e.g., `https://<your-username>-wurie-audio.hf.space`) and set these **Secrets** in your WurieAI app:
   - `WURIE_CUSTOM_TTS_URL=https://<your-username>-wurie-audio.hf.space/tts`
   - `WURIE_CUSTOM_STT_URL=https://<your-username>-wurie-audio.hf.space/stt`

---

## Option 2: Free Monthly Serverless GPUs — Modal (`$30/mo` free credits, scales to `$0`)

Best for 3B+ GPU models:
- **`Pullo-Africa-Protagonist/WurieTTS26`** (Orpheus-3B + SNAC 24kHz codec → `.wav`)
- **`Pullo-Africa-Protagonist/krio-STT-16bit-merged`** (Fast GPU Whisper ASR)
- **`Pullo-Africa-Protagonist/Wurie3n`** (Gemma 3n conversational checkpoint)

### Steps
```bash
pip install modal
modal setup
modal deploy workers/modal_wurie.py
```
Modal prints 3 live HTTPS URLs (`stt`, `tts`, `chat`). Paste them into your WurieAI **Secrets**:
- `WURIE_CUSTOM_STT_URL=<modal-stt-url>`
- `WURIE_CUSTOM_TTS_URL=<modal-tts-url>`
- `WURIE_CUSTOM_LLM_URL=<modal-chat-url>`
- `WURIE_CUSTOM_LLM_MODEL=Pullo-Africa-Protagonist/Wurie3n`

---

## Option 3: Lightning AI (LitServe) or Baseten

Any hosting provider that exposes one of these JSON contracts works out of the box with `server/ai.ts`:
- **STT (`WURIE_CUSTOM_STT_URL`):** `POST` JSON `{ "base64Audio": "...", "mimeType": "audio/webm", "languageHint": "Pular" }` → `{ "text": "..." }`
- **TTS (`WURIE_CUSTOM_TTS_URL`):** `POST` JSON `{ "text": "...", "language": "Pular" }` → `{ "base64Wav": "..." }` (or raw `audio/wav` bytes)
- **LLM (`WURIE_CUSTOM_LLM_URL`):** OpenAI-compatible `POST /v1/chat/completions`

> **Automatic Fallback:** If a free-tier worker is sleeping or timed out, WurieAI automatically falls back to the primary cloud inference backend so users never see an outage.
