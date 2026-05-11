import os
import json
import uuid
import tempfile
import requests
from typing import Optional
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()  # loads .env from the current working directory

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI
import fitz  # PyMuPDF
from docx import Document as DocxDocument

# ── CONFIG ────────────────────────────────────────────────────────────────

PROVIDER_MODE = "hybrid"  # "api" | "local" | "hybrid"
OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "llama3"
OPENAI_MODEL = "gpt-4o"  # Change to "gpt-3.5-turbo" for cheaper option

# ── In-memory session store ───────────────────────────────────────────────
sessions: dict[str, dict] = {}

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("DocLens API starting up…")
    yield
    print("DocLens API shutting down…")

app = FastAPI(title="DocLens API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Text extraction ───────────────────────────────────────────────────────

def extract_pdf(path: str) -> str:
    doc = fitz.open(path)
    text = "".join(page.get_text() for page in doc)
    doc.close()
    return text.strip()

def extract_docx(path: str) -> str:
    doc = DocxDocument(path)
    return "\n".join(p.text for p in doc.paragraphs if p.text.strip())

def extract_txt(path: str) -> str:
    with open(path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read().strip()

def extract_text(path: str, filename: str) -> str:
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext == "pdf":  return extract_pdf(path)
    if ext == "docx": return extract_docx(path)
    if ext == "txt":  return extract_txt(path)
    raise ValueError(f"Unsupported file type: {ext}")

def truncate(text: str, max_words: int = 15000):
    words = text.split()
    truncated = len(words) > max_words
    return " ".join(words[:max_words]), min(len(words), max_words), truncated

# ── LLM LAYER (HYBRID) ────────────────────────────────────────────────────

def ollama_call(prompt: str, max_tokens: int = 800) -> str:
    try:
        res = requests.post(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False
            },
            timeout=60
        )
        return res.json().get("response", "").strip()
    except Exception as e:
        print("Ollama error:", e)
        return "Error: Local model failed."


def llm(system: str, messages: list[dict], max_tokens: int = 1200) -> str:
    # Build OpenAI-format messages with system prompt
    openai_messages = [{"role": "system", "content": system}] + messages

    # Convert chat → single prompt for Ollama fallback
    prompt = system + "\n\n"
    for m in messages:
        prompt += f"{m['role'].upper()}: {m['content']}\n"
    prompt += "\nASSISTANT:"

    # LOCAL MODE
    if PROVIDER_MODE == "local":
        return ollama_call(prompt, max_tokens)

    # API MODE
    if PROVIDER_MODE == "api":
        resp = client.chat.completions.create(
            model=OPENAI_MODEL,
            max_tokens=max_tokens,
            messages=openai_messages,
        )
        return resp.choices[0].message.content or ""

    # HYBRID MODE — try OpenAI first, fall back to Ollama
    try:
        resp = client.chat.completions.create(
            model=OPENAI_MODEL,
            max_tokens=max_tokens,
            messages=openai_messages,
        )
        return resp.choices[0].message.content or ""
    except Exception as e:
        print("OpenAI failed → fallback to Ollama:", e)
        return ollama_call(prompt, max_tokens)

# ── Models ────────────────────────────────────────────────────────────────

class SummariseRequest(BaseModel):
    session_id: str
    length: str = "medium"

class KeyPointsRequest(BaseModel):
    session_id: str

class SentimentRequest(BaseModel):
    session_id: str

class AskRequest(BaseModel):
    session_id: str
    question: str

class ClearRequest(BaseModel):
    session_id: str

# ── Endpoints ─────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    ext = (file.filename or "").rsplit(".", 1)[-1].lower()
    if ext not in {"pdf", "docx", "txt"}:
        raise HTTPException(400, "Only PDF, DOCX and TXT files are supported.")

    with tempfile.NamedTemporaryFile(suffix=f".{ext}", delete=False) as tmp:
        tmp.write(await file.read())
        tmp_path = tmp.name

    try:
        raw = extract_text(tmp_path, file.filename or "file.txt")
    except Exception as e:
        raise HTTPException(422, f"Extraction failed: {e}")
    finally:
        os.unlink(tmp_path)

    if not raw:
        raise HTTPException(422, "Empty document.")

    text, word_count, truncated = truncate(raw)
    session_id = str(uuid.uuid4())

    sessions[session_id] = {
        "text": text,
        "chat_history": [],
    }

    return {"session_id": session_id, "word_count": word_count}


@app.post("/summarise")
def summarise(req: SummariseRequest):
    s = sessions.get(req.session_id)
    if not s:
        raise HTTPException(404, "Session not found.")

    length_hint = {
        "short": "in 2-3 sentences",
        "medium": "in 1-2 paragraphs",
        "long": "in a detailed multi-paragraph summary",
    }.get(req.length, "in 1-2 paragraphs")

    prompt = f"Summarise this document {length_hint}:\n\n{s['text']}"
    result = llm(
        "You are an expert document analyst. Provide clear, accurate summaries.",
        [{"role": "user", "content": prompt}]
    )
    return {"result": result}


@app.post("/keypoints")
def key_points(req: KeyPointsRequest):
    s = sessions.get(req.session_id)
    if not s:
        raise HTTPException(404, "Session not found.")

    prompt = (
        "Extract the top key points from this document as a bullet list. "
        "Return only the bullet points, one per line, each starting with '- '.\n\n"
        f"{s['text']}"
    )
    raw = llm(
        "You are an expert at identifying the most important insights in documents.",
        [{"role": "user", "content": prompt}]
    )

    try:
        points = json.loads(raw)
    except Exception:
        points = [l.strip().lstrip("- ").strip() for l in raw.split("\n") if len(l.strip()) > 10]

    return {"result": points[:10]}


@app.post("/sentiment")
def sentiment(req: SentimentRequest):
    s = sessions.get(req.session_id)
    if not s:
        raise HTTPException(404, "Session not found.")

    prompt = (
        "Analyse the overall sentiment and tone of this document. "
        "Include: overall sentiment (positive/negative/neutral/mixed), confidence, "
        "emotional tone, and a brief explanation.\n\n"
        f"{s['text'][:3000]}"
    )
    result = llm(
        "You are an expert in sentiment and tone analysis.",
        [{"role": "user", "content": prompt}]
    )
    return {"result": result}


@app.post("/ask")
def ask(req: AskRequest):
    s = sessions.get(req.session_id)
    if not s:
        raise HTTPException(404, "Session not found.")

    # Include recent chat history for context (last 6 turns)
    history = s.get("chat_history", [])[-6:]
    messages = history + [{"role": "user", "content": req.question}]

    answer = llm(
        f"Answer questions strictly based on the following document. "
        f"If the answer is not in the document, say so clearly.\n\n"
        f"DOCUMENT:\n{s['text']}",
        messages
    )

    # Save to chat history
    s["chat_history"].append({"role": "user", "content": req.question})
    s["chat_history"].append({"role": "assistant", "content": answer})

    return {"result": answer}


@app.post("/clear")
def clear(req: ClearRequest):
    sessions.pop(req.session_id, None)
    return {"success": True}
