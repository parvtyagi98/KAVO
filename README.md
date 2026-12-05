# KAVO — Cross-Lingual Voice Commerce & Autonomous Store Ledger

> **Zyrelyx Global AI Hackathon Submission**
> An autonomous, cross-lingual voice-to-ledger commerce, inventory, and recurring micro-credit (**Store Ledger**) SaaS platform engineered for neighborhood merchants (*kirana* stores, pharmacies, restaurants, cafes) and everyday shoppers—combining **Google Gemini multimodal extraction** with **100% deterministic financial, inventory, and cryptographic SHA-256 ledger guardrails**.

---

## 1. Executive Overview

Hundreds of millions of neighborhood stores run on informal spoken orders and recurring verbal store credit (*fiado*, *daftari*, neighborhood running tabs). **KAVO** modernizes this entire counter-to-settlement lifecycle without forcing shopkeepers or customers to abandon their natural language, local weights, or neighborhood trust practices.

### Core Platform Pillars
- **Clean Commercial Light Mode UI:** Purpose-built high-contrast Light Mode workspace (`#F8FAFC` canvas, `#FFFFFF` cards, `#E2E8F0` borders) designed to feel effortless for everyday shoppers and 1-tap fast for busy shop counters.
- **40+ Supported Languages with Dual Subtitles:** Customers speak or type in **42+ regional languages** mixed with English (code-switching) with native + English subtitles, while orders and notifications automatically adapt to each participant's registered language.
- **Registration-Driven Location & ISO 4217 Currency Auto-Binding:** Every customer and seller automatically binds their city, country tax profile, payment rails, and **ISO 4217 currency** (`INR ₹`, `MXN $`, `KES KSh`, `AED د.إ`, `GBP £`, `USD $`, `EUR €`, `JPY ¥`, `SGD S$`, `BRL R$`) at sign-up—editable anytime in Settings.
- **Strict Customer vs. Seller Role Separation:** Clean role-isolated portals (`Shop Nearby` & `My Orders & Ledger` for Customers; `Orders`, `Stock`, `Ledger (LDG-XXX)`, and `Settings & AI` for Sellers) backed by role-filtered 1-click demo switchers.

---

## 2. Key Capabilities & End-to-End Workflows

### A. Catalog-Grounded Cross-Lingual Voice Ordering (Customer Portal)
- **Hardware Noise-Suppressed Continuous Capture:** Uses `navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })`, continuous `SpeechRecognition`, a live Web Audio `AnalyserNode` voice-level waveform inside the **"Listening… Tap to Finish"** button, and **4-second post-speech silence auto-finish**.
- **Multimodal Audio + Transcript Parsing:** Recorded audio clips and live speech drafts are sent together with the **open store's exact menu catalog** (item IDs, English names, native-language translations, HSN codes, units, and local aliases) to **Gemini (`gemini-4-hydrogen`)** with a hardened multilingual & phonetic deterministic fallback.
- **Regional Numbers & Local Unit Normalization:** Accurately interprets regional spoken numbers (*ek/do/teen/char/paanch*, *ondu/eradu/mooru/naalku/aidu*, Devanagari/Kannada digits, Spanish, Swahili), spoken payment terms (*ledger*, *tab*, *credit*), and colloquial weights (*`1 pav` = 250g*, *`aadha kilo` / `medio kilo` / `nusu kilo` = 500g*) relative to each item's base unit.
- **Instant Confirmation & Bilingual Seller Orders:** Immediately displays crisp **"Matched to Cart"** pills below the voice box (or lists 2–3 available store items if nothing matched). On the Seller's `Orders` dashboard, every incoming line item renders **bilingually (Seller's native script + English)**.

### B. 6-Step Trust & Pickup State Machine
1. **Voice or Tap Order Placement:** Customer places an order as **Buy Once**, **Weekly Ledger**, or **Biweekly Ledger** with a single non-intrusive spoken confirmation in their chosen language (with a header mute/unmute toggle).
2. **Seller Confirmation Without PIN:** Seller reviews the translated order card and confirms with prep time (`5m`, `10m`, `15m`, `20m`) or Inventory Autopilot—**no PIN is required or accepted at confirmation**.
3. **Automatic Pickup Countdown Timer:** Confirmation immediately starts a synchronized live pickup timer on both portals and mints a private **4-digit Pickup PIN** for the Customer. Unpicked orders never create premature credit debt.
4. **Physical Handover via 4-Digit Pickup PIN:** Exclusively at counter handover, verifying the customer's 4-digit Pickup PIN simultaneously syncs the **Customer's Store Ledger** and the **Seller's `LDG-XXX` Ledger Customers directory**, deducts sold item stock once, updates the customer's deterministic `0–100` Trust Score, and appends a **Web Crypto SHA-256** hash-chained block.
5. **Automated 3-Day Pre-Debit Reminders:** Three days before a weekly or biweekly Autopay debit, **KAVO** sends a localized reminder (with protected `{{amount}}`, `{{dueDate}}`, and `{{ledgerId}}` numeric placeholders) plus an optional custom message authored by the seller.
6. **Default Autopay + Flexible Pay Now & Real-Time Payment Visibility:**
   - **Customer Side:** Accounts settle automatically on the due date, or customers can click any store card under **My Ledger & Bills** to open the **Store Ledger Summary** drawer, inspect exact **Pending Bills**, and tap **Pay Now** (**UPI, Net Banking, Card, or Cash at Shop**)—immediately reducing or cancelling scheduled Autopay so double-charging is impossible.
   - **Seller Side:** Every completed digital payment, Autopay debit, Buy Once settlement, or confirmed Cash-at-Shop payment triggers an instant emerald **"Payment Received"** banner alert showing the **Remaining Ledger Balance**, an unread counter on the `Ledger` tab, and a persistent **Recent Payments Received** audit log.

### C. Multi-Agent Automated Stock Filing & Inventory Governance (Seller Portal)
- **Read-Only `Stock` Tab with `< 10` Red Alerts:**
  - Automatically deducts exact sold quantities when orders complete via the 4-digit Pickup PIN (zero double-counting).
  - Displays a live summary strip (`Total SKUs`, `Low Stock Alerts (< 10)`, `Out of Stock`) and a red counter badge on the `Stock` navigation tab whenever any item drops below `10`.
  - Automatically badges low items with red **`Stock Low`** alerts (and **`Stock Low · Out of Stock`** at `0`, disabling customer ordering for out-of-stock SKUs).
  - Strictly **read-only** on the `Stock` tab to prevent accidental counter edits—all manual or AI-assisted restocking lives inside `Settings & AI`.
- **Multimodal Photo/PDF Invoice OCR + HSN Disambiguation (`Settings & AI`):**
  - 3-agent stock filing pipeline:
    1. **`Multimodal Invoice OCR Agent`** — Extracts supplier metadata, raw product descriptions, HSN codes, quantities, pack units, and unit costs from uploaded wholesale bill photos (`JPG`/`PNG`/`WEBP`) or `PDF` invoices.
    2. **`HSN Matcher & Unit Normalizer Agent`** — Normalizes wholesale bulk packs (`1 peti = 24 pcs`, `1 darjan = 12 pcs`, `1 sack = 25 kg`, `1 carton = 12 pcs`, `1 box = 10 strips`) into exact retail stock increments and uses **HSN Codes** (e.g., `04061000`, `11010000`, `04012000`) to disambiguate similarly named SKUs and prevent cross-product collisions.
    3. **`Stock Guardrail & Sync Agent`** — Validates positive bounds, flags low-confidence or unmatched HSN rows for explicit seller review, updates live SKU quantities atomically, and logs every restock in the tamper-evident audit trail.

---

## 3. Multi-Agent Architecture & Deterministic Guardrails

```mermaid
flowchart TD
    subgraph Intake["Multimodal Intake Layer"]
        C1["Customer Voice / Text\n(Noise-Suppressed Mic + Continuous Speech\n42+ Languages + Mixed English)"]
        S1["Seller Wholesale Invoice\n(Scanned Photo / PDF Upload\nInside Settings & AI)"]
    end

    subgraph Gemini["Server-Side Gemini Proxy (/api/gemini/*)"]
        G1["Gemini Multimodal Order Parser\n(Audio + Transcript + Store Catalog\nHSN & Native Names -> Strict JSON)"]
        G2["Agent 1: Multimodal Invoice OCR Agent\n(Photo / PDF Extraction -> Strict JSON)"]
    end

    subgraph Agents["Deterministic Domain & Normalization Core (TypeScript)"]
        D1["Regional Number & Colloquial Unit Normalizer\n(1 pav=250g · aadha kilo=500g · Phonetic Fallback)"]
        D2["Agent 2: HSN Matcher & Unit Normalizer\n(HSN Disambiguation · 1 peti=24 pcs · 1 sack=25 kg)"]
        D3["Prompt-Injection & Protected Placeholder Guard\n({{amount}} · {{dueDate}} · {{ledgerId}})"]
        D4["Integer Minor-Unit Accounting & ISO 4217 Engine\n(paidNowMinor + creditAddedMinor === grandTotalMinor)"]
    end

    subgraph Sync["Custody Gate, Inventory & Tamper-Evident Ledger"]
        L1["4-Digit Pickup PIN Gate\n(Simultaneous Customer + LDG-XXX Sync\n+ Automatic Stock Deduction + <10 Low Alerts)"]
        L2["Agent 3: Stock Guardrail & Sync Agent\n(Atomic SKU Restock + Unmatched HSN Review)"]
        L3["Web Crypto SHA-256 Hash-Chained Audit Ledger\n(Sequential Genesis Chain + 1-Click Tamper Verify)"]
    end

    C1 --> G1 --> D1 --> D3 --> D4 --> L1 --> L3
    S1 --> G2 --> D2 --> L2 --> L3
```

### Why the LLM Never Touches Financial or Inventory Math
- **Integer Minor-Unit Precision:** All line totals, taxes, split payments, and Ledger balances are computed in deterministic integer minor units (paise/cents/sen) with invariant verification (`paidNowMinor + creditAddedMinor === grandTotalMinor`).
- **Catalog-Locked Pricing:** Gemini only proposes catalog item IDs, quantities, and translations; unit prices and ISO 4217 currency formatting are always resolved strictly from the store's authoritative catalog.
- **Deterministic Stock & PIN Custody:** Stock deductions fire strictly once upon 4-digit Pickup PIN verification, and wholesale restock multipliers (`peti`, `darjan`, `sack`, `carton`) are calculated deterministically outside the LLM.
- **Cryptographic Verification:** Every ledger posting and settlement is chained sequentially via `window.crypto.subtle.digest('SHA-256')` from `GENESIS_HASH`, verifiable live with one click.

---

## 4. Built-In Judge Evaluation Suite & Demo Accounts

### 8 Pre-Seeded Test Profiles (Role-Filtered 1-Click Picker)
On the Entry / Login screen, selecting **"I am a Customer"** displays **only the 4 Customer profiles**, and selecting **"I am a Seller"** displays **only the 4 Seller profiles**:

| Role | Profile Name | Location & Currency | Language / Category |
| :--- | :--- | :--- | :--- |
| **Customer 1** | **Ananya Rao** | Bengaluru, India (`INR ₹`) | Hindi + English |
| **Customer 2** | **Ramesh Kumar** | Bengaluru, India (`INR ₹`) | Kannada + English |
| **Customer 3** | **Carlos Mendoza** | Bengaluru, India (`INR ₹`) | Spanish + English |
| **Customer 4** | **Amina Hassan** | Bengaluru, India (`INR ₹`) | Swahili + English |
| **Seller 1** | **Sri Lakshmi Organic Kirana** | Bengaluru, India (`INR ₹`) | Kirana & Grocery · Full HSN Catalog |
| **Seller 2** | **Sanjeevani Neighborhood Pharmacy** | Bengaluru, India (`INR ₹`) | Pharmacy · Verified Storefront Photo & HSN Catalog |
| **Seller 3** | **Malgudi Brass Tiffin & Kaapi** | Bengaluru, India (`INR ₹`) | Restaurant / Tiffin · Made-to-Order |
| **Seller 4** | **Flour & Gilt Roastery** | Bengaluru, India (`INR ₹`) | Cafe & Bakery · Artisan Menu |

*(Additional pre-seeded neighborhood stores are also available across Mexico City `MXN`, Nairobi `KES`, Dubai `AED`, London `GBP`, New York `USD`, and Tokyo `JPY` when testing international location/currency switching.)*

### Judge Evaluation Tools (`Seller Portal → Settings & AI`)
- **1-Click Judge Scenarios:** Instantly simulate end-to-end bilingual voice ordering, 4-digit PIN dual-ledger handover (`LDG-XXX`), 3-day pre-debit localization, prompt-injection defense, and multimodal Photo/PDF invoice stock filing.
- **System Architecture Inspector:** Live visual breakdown of active AI engine status (`gemini_live` vs. `deterministic_fallback`), API proxy isolation, and agent pipeline telemetry.
- **Safety & Math Evals Scorecard:** One-click automated test suite verifying colloquial unit math, integer minor-unit conservation, HSN disambiguation, prompt-injection blocking, protected reminder placeholders, and live SHA-256 hash-chain integrity.

---

## 5. Tech Stack & Local Setup Instructions

### Tech Stack
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Motion
- **AI & Multimodal Engine:** Google Gemini API (`@google/genai` — `gemini-4-hydrogen` & `gemini-3.5-transcribe`) proxied securely server-side via Express (`server.ts`)
- **Voice & Audio Pipeline:** Web Audio API (`AudioContext` + `AnalyserNode`), `MediaDevices.getUserMedia` (echo cancellation + noise suppression + auto gain), `MediaRecorder`, Browser Web Speech API (`SpeechRecognition` & `speechSynthesis`)
- **Cryptography & Build Tooling:** Browser Web Crypto API (`SHA-256`), Vite, `tsx`, Node.js

### Local Setup
```bash
# 1. Clone the repository
git clone <your-repo-url>
cd kavo

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=your_google_gemini_api_key
# (Optional: if omitted, KAVO seamlessly runs on its local deterministic engine)

# 4. Run full-stack development server (Express API proxy + Vite SPA on http://localhost:3000)
npm run dev
```

### Production Build & Type Check
```bash
npm run lint
npm run build
npm start
```

> **Live Microphone Testing Note:** For live voice ordering (`getUserMedia` + `SpeechRecognition`), open the app in a top-level browser tab (`http://localhost:3000` or a deployed HTTPS URL on Vercel/Netlify) and grant microphone permission when prompted. If microphone access is unavailable or declined, you can type mixed regional + English orders directly into the order box for identical catalog-grounded parsing.
