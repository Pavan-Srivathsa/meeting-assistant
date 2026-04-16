# Meeting Intelligence

A real-time meeting assistant that transcribes audio, surfaces live contextual suggestions, and answers questions via a streaming chat panel.

## Quick Start

```bash
npm install
npm run dev
# Open http://localhost:5173
# Paste your Groq API key in Settings on first load
```

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | React 18 + Vite | Fast dev server, minimal config |
| State | Zustand | Tiny, no boilerplate, easy to serialize for export |
| Transcription | Whisper Large V3 (Groq) | Spec requirement |
| LLM | llama-3.3-70b-versatile (Groq) | Fast, capable, configurable in Settings |
| Styling | Plain CSS + CSS variables | No build step overhead, full control |
| Hosting | Local / any static host | No server needed — all API calls are client-side |

## Architecture

Pure frontend — no backend. All Groq API calls happen directly from the browser using the user's own API key (stored in `localStorage`, never transmitted anywhere else).

```
Browser
 ├── Left  : MediaRecorder → 30s blobs → Whisper Large V3 → transcript chunks
 ├── Middle: every 30s (or on demand) → LLM → 3 suggestion cards
 └── Right : click/type → streaming LLM → chat panel
```

### Audio chunking strategy

Rather than using `timeslice` (which produces incomplete codec frames), the recorder stops and restarts every 30 seconds. This gives Whisper a self-contained, complete audio blob each time, which produces cleaner transcription.

## Prompt Strategy

### Live Suggestions

The suggestion prompt does three things in one call:

1. **Classify the conversational moment** — meeting, interview, debate, lecture, etc. This shapes what types of suggestions are appropriate.
2. **Identify what's most actionable right now** — unanswered questions, bold claims, vague terms, missing angles.
3. **Enforce type variety** — the 3 suggestions must be different types from the taxonomy: `answer`, `question`, `talking_point`, `fact_check`, `clarification`.

Key design decision: **previews must have standalone value**. A suggestion card should be worth reading even if never clicked. This required explicit instruction because models naturally lean toward teaser copy ("Find out why...").

Context window defaults to 90 seconds — tight enough to stay relevant to what's happening now, wide enough for coherent context.

### Chat

The chat system prompt always includes the full transcript. Answers are grounded in what was actually said; when the transcript is insufficient, the model draws on general knowledge and says so. Responses are streamed for low perceived latency.

### Settings

All prompts, context window size, and model name are editable at runtime in the Settings panel. Defaults are hardcoded as named constants in `src/prompts/defaults.js`.

## Export Format

```json
{
  "exported_at": "2024-01-15T14:30:00.000Z",
  "transcript": [
    { "timestamp": "...", "text": "..." }
  ],
  "suggestion_batches": [
    {
      "timestamp": "...",
      "suggestions": [
        {
          "type": "answer|question|talking_point|fact_check|clarification",
          "preview": "...",
          "detail_prompt": "..."
        }
      ]
    }
  ],
  "chat_history": [
    { "timestamp": "...", "role": "user|assistant", "content": "..." }
  ]
}
```

## Tradeoffs

- **No backend** → simpler deploy, but CORS depends on Groq supporting browser-direct calls (they do)
- **localStorage for API key** → convenient, but not suitable for shared/public computers
- **90s suggestion context** → stays relevant but misses very early context; full transcript always used for chat
- **30s transcript chunks** → latency before first text appears; could go to 15s at cost of more API calls
