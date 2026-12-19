# MyFood — Launch Video Plan (`/brag-slim`)

## Brief
- **Project:** MyFood (self-hosted household pantry, meal, and grocery tracker)
- **Format:** Vertical (`1080×1920`, 30 fps)
- **Duration:** 30.0 s (900 frames, 15 bars at 120 BPM)
- **Tone:** `yc-parody` — deadpan Silicon Valley startup launch, played completely straight, hard cuts on the musical downbeat, contrasting enterprise-pitch deadpan claims with MyFood's charming hand-drawn ink-on-paper fried-egg UI.
- **Core Focus:** Updating your household pantry effortlessly through AI assistants (**Claude, ChatGPT, Gemini**) via MyFood's 30-tool remote MCP server — using text, voice commands, and photos (receipts / open fridge).

## Inspect Summary
- **What is it:** A self-hosted household pantry & meal tracker with a hand-drawn ink-on-paper UI and a 30-tool remote MCP server + Siri Shortcuts + photo AI.
- **Who it's for:** Households and roommates who want live fridge inventory, expiry warnings, and shopping lists without ever filling out grocery forms by hand.
- **What sets it apart:** One MCP connector URL plugs your fridge straight into Claude, ChatGPT, and Gemini — plus voice dictation and receipt/fridge photos — mutating real stock in seconds.
- **Funniest / most impressive claim:** We built a 30-tool MCP server and multimodal AI pipeline so nobody in the house has to manually log 3 eggs.
- **Visual hook:** Deadpan startup pitch card ("PRE-SEED · $0 RAISED — Manual pantry tracking is broken.") cutting hard into MyFood's fried-egg emblem, real MCP connector card, and live sketchbook pantry cards ticking down/up in real time.
- **Real UI & data hygiene:** Reuses MyFood's real `tokens.css`, `base.css`, `components.css`, `@fontsource/permanent-marker`, `@fontsource/patrick-hand`, `favicon.svg`, and component markup (`.top`, `.card`, `.cat`, `.items`, `.item`, `.level`, `.low`, `.out`, `.note`, `.toast`, `.tabbar`). All items and users use fictional demo stand-ins (`Sam 🦊`, `Robin 🐻`, `Eggs`, `Oat milk`, `Bolognese`, `Baby spinach`, `Butter`) and fictional connector URL (`https://myfood.example/mcp/mf_demo•••`) — zero real database rows, secrets, or production hostnames.
- **One-line share caption:** We gave our fridge 30 MCP tools so you can update the pantry with Claude, ChatGPT, Gemini, voice, or a photo — because nobody is manually logging 3 eggs.

## Visual Identity (from source)
- **Palette:** Paper `#ece2c6` (dot grid), Card `#fbf5e4`, Ink `#1d1a16`, Muted `#5d5446`, Red `#d9412b` (`#f6cfc4` bg), Gold `#f2b632`, Green `#2e7d3a` (`#cde6c0` bg), Blue `#2b5fa8`, Sticky Note `#fff27a`.
- **Typography:** `Permanent Marker` (display/headers/quantities) + `Patrick Hand` (body/UI copy) loaded directly from `node_modules/@fontsource/`.
- **Vertical Safe Zones (1080×1920):**
  - All readable content kept within `y: 260–1520` (inside the `13%–80%` band, `250–1536`).
  - All readable content in the lower half (`y > 960`) kept within `x: 64–920` (clear of the right `140px` platform UI column `x >= 940`).

## Music & Sound Grid
- **Tempo:** `120 BPM` (`0.500s` = `15 frames` per beat; `2.000s` = `60 frames` per 4-beat bar).
- **Key:** D major / B minor pentatonic (warm, crisp indie-tech Rhodes + plucked bass + marimba arpeggio + brushed drums).
- **Integrated SFX:** All UI ticks, assistant connection chimes, voice completion swells, camera shutter click, and pantry restock shimmers are pitched to the D major scale, quantized to the 120 BPM beat grid, and routed through the same room reverb bus softly under the music.

## Scene-by-Scene Storyboard (30.0s / 900 frames)

| Scene | Time | Frames | Bars (120 BPM) | Claim & Action | Settled Read Time |
|---|---|---|---:|---|---|
| **1. Hook** | `0.0s – 4.0s` | `0 – 119` | Bars 1–2 | Stamp `PRE-SEED · $0 RAISED`. Headline snaps in on beats 1–2: **"Manual pantry tracking is broken."** Subline: *"Nobody is logging 3 eggs by hand."* Sticky-note checklist of tedious form steps slams in at `2.0s`, crossed out in red ink + `REJECTED` stamp. | 2.0–3.5 s |
| **2. Reveal + MCP Connect** | `4.0s – 8.0s` | `120 – 239` | Bars 3–4 | Hard cut. Fried-egg logo + **MyFood** (`Permanent Marker`, red). Headline: **"30 MCP tools. For your fridge."** Real MyFood MCP connector `.card` (`https://myfood.example/mcp/mf_demo•••`) copies URL, plugging into **Claude**, **ChatGPT**, and **Gemini** badges locking in as `✓ Connected` on beats 10, 11, 12. | 2.5 s |
| **3. Highlight 1 — Text** | `8.0s – 14.0s` | `240 – 419` | Bars 5–7 | Hard cut. **"1. Just text it."** Upper card: **Claude** chat — *"Had 3 eggs and 200ml oat milk"* → `⚙ log_event(eat)` `✓ Done`. Lower real MyFood Pantry grid (4 live `.item` cards): on beat 21 (`10.0s`), `🥚 Eggs` ticks `7 → 4 pc`, `🥛 Oat milk` ticks `600 → 400 ml`, real `.toast` pops (`Logged 3 Eggs, 200ml Oat milk · Undo`). | 3.5 s |
| **4. Highlight 2 — Voice** | `14.0s – 20.0s` | `420 – 599` | Bars 8–10 | Hard cut. **"2. Or just talk."** Upper card: **ChatGPT / Gemini Voice · Siri** with live beat-synced waveform + dictated prompt: *"Cooked 4 portions of Bolognese — 500g beef, 400g fusilli."* → `⚙ cook_meal` `✓ Saved`. Lower real MyFood Pantry grid: on beat 37 (`18.0s`), `🥩 Minced beef` drops `500 → 0 g` (`.out`), `🍝 Fusilli` `750 → 350 g`, `🍲 Bolognese` springs alive `4 port · 1200 g` (`⏰ 4d left`) + `.toast`. | 2.0–3.5 s |
| **5. Highlight 3 — Photo** | `20.0s – 26.0s` | `600 – 779` | Bars 11–13 | Hard cut. **"3. Or snap a photo."** Upper card: **Gemini · Photo** with crisp hand-drawn grocery receipt / open fridge snapshot + shutter flash at `20.5s` + scan sweep → `⚙ log_event(buy: Eggs, Spinach, Butter)` `✓ Restocked`. Lower real MyFood Pantry cards: on beat 45 (`22.0s`), `🥚 Eggs` (`2 → 12 pc`) & `🥬 Spinach` (`25 → 175 g`) flip from yellow `.low` to stocked cream, `🧈 Butter` (`0 → 250 g` `new`) flips from `.out` to stocked + `.toast`. | 3.5 s |
| **6. Punchline / Outro** | `26.0s – 30.0s` | `780 – 899` | Bars 14–15 | Hard cut. Fried-egg emblem + **MyFood**. **"Your pantry now has an API."** Pill strip: `Claude · ChatGPT · Gemini · Voice · Photo`. Gold `.btn.big` CTA badge: `Self-hosted · Open Source · MCP Ready`. Deadpan footer: `0 VCs harmed. Still just your fridge.` | 3.25 s |

## Poster (`brag.jpg`) Selection
Will inspect settled stills from Scene 2 (`t = 7.2s`) and Scene 6 (`t = 28.5s`) and select the sharpest, most scroll-stopping settled frame as `brag.jpg`, then replace frame 0 of `brag.mp4` cleanly without shifting duration or audio sync.
