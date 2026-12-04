# PackCheck AI - Legal Metrology Compliance Checker

An intelligent compliance checking platform for packaged commodities adhering to the **Legal Metrology (Packaged Commodities) Rules, 2011 (LMPC Rules, 2011)** for the Ministry of Consumer Affairs, Food & Public Distribution, Government of India.

---

## Features

- **Multi-Input Specimen Inspection**: Upload product packaging photos, high-resolution scans, or test specimens.
- **Web Patrol (E-Commerce Ingestion)**: Audit packaged commodity listings across major e-commerce marketplaces (Amazon, Flipkart, Blinkit, Zepto, etc.).
- **7-Stage PackCheck AI Pipeline**:
  1. Packaged Product Ingestion
  2. Scan / Upload Capture
  3. Label & Principal Display Panel (PDP) Area Detection
  4. Multimodal OCR & Vision Statutory Analysis
  5. Mandatory Declaration Extraction (MRP, Net Qty, Dates, Packer details)
  6. Rule Adjudication under LMPC Rules, 2011
  7. Compliance Determination & Statutory Penalty Ledger
- **Multi-Tier AI Rotation & Failover Architecture**:
  - **1st Priority**: Multimodal Vision API (all keys race in parallel — first response wins; round-robin pointer balances quota across keys; 25s per-attempt timeout).
  - **2nd Priority**: Secondary Multimodal Vision failover model.
  - **3rd Priority**: Offline Deterministic Rule Adjudication Engine.
  - **Fast Payload**: Client-side image downscaling (max 1600px JPEG) before upload; structured JSON output (`responseMimeType`) and minimized model thinking for low-latency inference.

---

## Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/dakshgoyal1812/Satyalabel.git
cd Satyalabel
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your API keys:
```bash
cp .env.example .env
```
Populate your `.env` file:
```env
GEMINI_API_KEY=your_primary_gemini_api_key_here
GEMINI_API_KEY_2=your_secondary_gemini_api_key_here
OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_MODEL=your_vision_model_here
```

> **Security Note**: Never commit `.env` containing real credentials to Git. It is automatically ignored by `.gitignore`.

### 3. Run Locally
Serve the application with any static web server:

**Using Python:**
```bash
python -m http.server 8000
```
Open [http://localhost:8000](http://localhost:8000) in your browser.

**Using Node.js:**
```bash
npx serve .
```

---

## License
Statutory compliance tool designed for Legal Metrology enforcement and packaged commodity auditing.

## Supabase production integration

The browser app uses Supabase Auth (email/password) and the `public.user_scans` table.
The Supabase URL and publishable/anon key are public client configuration; never put a
service-role key in browser code or commit it to this repository.

1. Set `SUPABASE_URL` and `SUPABASE_ANON_KEY` in Vercel for Production, Preview,
   and Development. The connected project is configured to use these variables.
2. Ensure the database has `public.profiles`, `public.user_scans`, and
   `public.scans` with RLS enabled and owner-only policies based on `auth.uid()`.
3. Apply `supabase/migrations/20261205000100_harden_profile_roles.sql` to prevent
   signed-in users from assigning themselves the administrator role.
4. Open the Access Console and use **Create officer account** with an email and
   password (minimum 8 characters). If email confirmation is enabled, confirm the
   message before signing in.
5. Sign in with that account. The app loads only that user's scan reports and writes
   new reports with the authenticated user ID. RLS is the database enforcement layer.

Demo buttons are intentionally disabled for production authentication. Administrator
access must be granted by a trusted database administrator; a browser session cannot
elevate its own role.

AI provider keys are not shipped to the browser. The current Vercel project does not
have Gemini/OpenRouter provider credentials configured, so the scanner uses its
on-device OCR/rule-engine fallback until those provider secrets are configured in
Vercel. Do not add provider secrets to `.env.example` with real values or to Git.
