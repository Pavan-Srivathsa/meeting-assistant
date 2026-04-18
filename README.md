# Meeting Intelligence

A real-time meeting assistant that transcribes audio, surfaces live contextual suggestions, and answers questions via a streaming chat panel.

## Quick Start

```bash
npm install
npm run dev
# Open http://localhost:5173
# Paste your Groq API key in Settings (⚙) on first load
# Optional: set VITE_GROQ_API_KEY in a .env file to pre-fill it
```

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | React 18 + Vite | Fast dev server, minimal config |
| State | Zustand | Tiny, no boilerplate, easy to serialize for export |
| Transcription | Whisper Large V3 (Groq) | Low-latency, high-accuracy STT |
| LLM (suggestions + chat) | openai/gpt-oss-120b (Groq) | High quality, fast inference via Groq |
| Styling | Plain CSS + CSS variables | No build step overhead, full control |
| Hosting | Static — Vercel / Netlify / any CDN | No server needed; all API calls are client-side |

## Architecture

Pure frontend — no backend. All Groq API calls go directly from the browser using the user's own API key (stored in `localStorage`, never sent anywhere else).

```
Browser
 ├── Transcript Panel : MediaRecorder → 30s blobs → Whisper → transcript chunks
 │                      OR file upload → Web Audio chunker → Whisper (sequential)
 ├── Suggestions Panel: every 30s while recording (or on demand) → LLM → 3 cards
 └── Chat Panel       : click card / type question → streaming LLM → answer
```

### MediaRecorder chunking strategy

Rather than using `timeslice` (which produces incomplete codec frames that confuse Whisper), the recorder **stops and restarts every 30 seconds**. Each restart produces a self-contained, complete audio blob, yielding cleaner transcription with no frame-boundary artifacts.

### Large file handling

Files over 24 MB are decoded in the browser via the **Web Audio API**, split into sequential 24 MB WAV chunks, and transcribed in order. This avoids the Groq 25 MB upload limit without silently truncating long recordings.

### Suggestion interval stability (`getState()` pattern)

The 30-second suggestion interval reads live store state via `useSessionStore.getState()` inside the callback instead of closing over reactive Zustand subscriptions. This prevents `useCallback` + `useEffect` from re-creating the interval on every state change — a subtle bug that silently resets the 30-second clock on each transcript chunk.

### Decoupled upload trigger (`refreshTrigger`)

File uploads and paste imports call `requestRefresh()` on the store, incrementing a counter. The single `useSuggestions` hook instance watches that counter and fires. This prevents two hook instances from racing and producing duplicate API calls.

### Manual Refresh flush

When clicking Refresh while recording is active, `flushChunk()` is awaited first. This stops the current in-progress audio chunk early, sends it to Whisper, and restarts recording — so the suggestion generation sees the most recent spoken words before it fires.

## Prompt Strategy

### Live Suggestions

The suggestion prompt runs a 7-step internal pipeline in a single LLM call (all intermediate reasoning is silent; only the final JSON is output). It receives the last 90 seconds of transcript by default — tight enough to stay relevant to the current moment, wide enough for coherent context. Previous suggestion batches and recent chat messages are injected so the model never repeats topics already covered. Temperature is set to **0.5** — lower than a creative task to reduce hallucination, but above zero to allow variety across types. If JSON parsing fails on first attempt, a repair call fires at temperature 0 to fix malformed output before surfacing an error.

### Card Detail Expansion

When a suggestion card is clicked, the detail prompt fires with the **full transcript** (not the 90s window). Clicking a card is an explicit signal that the user wants depth, not recency — so the full context is appropriate here. The prompt instructs the model to lead with the most useful information, use bullets for lists, and stay grounded in what was actually said.

### Chat

The chat system prompt injects the transcript according to a configurable context window (default: full transcript, `chatContextSecs = 0`). The full-transcript default is intentional: chat questions are often retrospective ("what did they say about X earlier?") and a sliding window would miss the answer. Responses stream token-by-token for low perceived latency.

## Suggestion Pipeline (7 Steps)

| Step | What happens |
|---|---|
| **INPUT SAFETY** | Transcript and chat history labeled as data; prompt-injection text explicitly ignored |
| **1 — Classify** | Dominant + active mode: `sales_call`, `job_interview`, `investor_pitch`, `team_meeting`, `negotiation`, `technical_review`, `customer_support`, `lecture`, `coaching_or_therapy`, `difficult_1_on_1`, `casual`, `other` |
| **2 — Tone calibration** | Maps classification to type priorities and tone (e.g. `coaching_or_therapy` suppresses `close`, `red_flag`) |
| **3 — Extract moments** | Identifies unanswered questions, unfinalized decisions, vague ownership, risky assumptions, verifiable claims, stall risks |
| **4 — Generate 5–8 candidates** | Multiple angles across the full type vocabulary with per-type guardrails |
| **5 — Score candidates** | Impact · Specificity · Timeliness · Novelty · Standalone value · Tone fit |
| **6 — Select best set of 3** | Different types, zero overlap, covers: resolve a moment / address risk / move forward |
| **7 — Assign urgency** | `now` vs `explore`; hard cap of **at most 1 "now"** per batch |

### Suggestion Types

| Type | Color | When to use |
|---|---|---|
| `answer` | Blue | An explicit question was asked and the preview gives the actual answer |
| `question` | Purple | A follow-up question that advances the conversation |
| `talking_point` | Green | An angle, data point, tradeoff, or counterpoint worth raising |
| `fact_check` | Yellow | A specific, verifiable factual claim was made |
| `clarification` | Gray | A vague term, scope, decision, or commitment needs defining |
| `action_item` | Teal | A concrete commitment was voiced |
| `red_flag` | Orange | Surfaces a risk, inconsistency, or likely problem |
| `pivot` | Pink | Redirects the conversation productively |
| `close` | Purple | Pushes toward a decision, agreement, or next step |

## Settings

| Setting | Default | Description |
|---|---|---|
| Groq API Key | — | Stored in `localStorage` only |
| Model | `openai/gpt-oss-120b` | Used for suggestions and chat |
| Suggestion Context Window | 90 s | Seconds of recent transcript fed to suggestion LLM |
| Chat Context Window | 0 (full) | Seconds of transcript for chat answers; 0 = full |
| Live Suggestion Prompt | (see `defaults.js`) | Editable; `{transcript}` placeholder |
| Card Detail Prompt | (see `defaults.js`) | Used on card click; `{transcript}` placeholder |
| Chat System Prompt | (see `defaults.js`) | Editable; `{transcript}` placeholder |

## Latency

| Measurement | Typical |
|---|---|
| Reload → first suggestion (with existing transcript) | ~2–4 s |
| Chat send → first token | ~400–800 ms |
| File upload → suggestions ready | ~5–15 s (scales with file size) |
| 30 s audio chunk → transcript text | ~1–2 s |

*Groq runs inference at ~400–600 tok/s for this model tier. Numbers above reflect a warm session on a fast connection.*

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
          "type": "answer|question|talking_point|fact_check|clarification|action_item|red_flag|pivot|close",
          "urgency": "now|explore",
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

- **openai/gpt-oss-120b via Groq** → Higher quality reasoning than smaller models at similar latency on Groq's hardware; model name may require updating if Groq renames it
- **No backend** → simpler deploy, CORS works because Groq supports browser-direct calls
- **localStorage for API key** → convenient, not suitable for shared/public computers
- **Full transcript for chat default** → retrospective questions (common in meetings) need early context; use the context window setting to restrict if transcripts grow very long
- **90 s suggestion window** → stays relevant to the current moment; falls back to full transcript when the window is empty (e.g. right after a file upload)
- **30 s transcript chunks** → ~1–2 s latency before first text; halving to 15 s would double Whisper API call frequency
- **Extended type taxonomy (9 types)** → more precise cards but the model must correctly classify; the 7-step pipeline and tone calibration reduce misclassification
- **`String.replace()` with function arg** → transcript text containing `$&` or `$1` would corrupt prompts via the second argument of `.replace()`; all injections use `() => value` to avoid this
- **`getState()` in intervals** → breaks the React reactive data-flow convention but is the correct pattern for stable long-running intervals that need fresh state without re-mounting
