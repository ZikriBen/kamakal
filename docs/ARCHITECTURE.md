# כמהקל? — Architecture

## Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | Tailwind CSS + shadcn/ui components |
| LLM | OpenAI GPT-4o (vision + text) |
| Auth | Firebase Auth (Google Sign-in) |
| Storage | localStorage (MVP) |
| Hosting | Cloudflare Pages |
| Serverless | Cloudflare Pages Functions |

## Project Structure

```
kamakal/
├── functions/
│   └── api/
│       └── chat.js              # Cloudflare Pages Function (LLM proxy)
├── public/
│   ├── _redirects               # SPA routing for Cloudflare
│   └── manifest.json            # PWA manifest
├── src/
│   ├── api/
│   │   └── client.js            # API client (chat + file helpers)
│   ├── lib/
│   │   ├── firebase.js          # Firebase init (lazy, guest fallback)
│   │   ├── AuthContext.jsx      # Auth provider + Google sign-in
│   │   ├── system-prompt.js     # LLM system prompt (Hebrew dietitian)
│   │   └── utils.js             # cn() helper
│   ├── components/
│   │   ├── LoginScreen.jsx      # Google sign-in landing
│   │   ├── HomePage.jsx         # Main dashboard with action cards
│   │   ├── ChatPage.jsx         # Chat with AI (text + image)
│   │   ├── BMICalculator.jsx    # BMI calculator
│   │   └── UserProfile.jsx      # Profile + daily calorie calc
│   ├── App.jsx                  # View router + auth gate
│   ├── main.jsx                 # React entry
│   └── index.css                # Tailwind + CSS variables
├── docs/
│   ├── ARCHITECTURE.md          # This file
│   └── PHASE2-PLAN.md           # Feature roadmap
├── vite.config.js               # Build config + dev LLM proxy
├── tailwind.config.js
├── package.json
└── .env.local                   # API keys (not committed)
```

## Data Flow

```
User (text/image)
  │
  ▼
ChatPage.jsx
  │ builds messages array with system prompt
  ▼
/api/chat (POST)
  │
  ├── Local dev: Vite middleware (vite.config.js)
  └── Production: Cloudflare Pages Function (functions/api/chat.js)
        │
        ▼
    OpenAI API (GPT-4o / GPT-4o vision)
        │
        ▼
    Response → rendered as Markdown in chat
```

## Auth Flow

```
Firebase not configured (dev):
  → Guest user auto-signed-in
  → All features available

Firebase configured (production):
  → Login screen with Google Sign-in
  → signInWithPopup → Firebase Auth
  → onAuthStateChanged → set user
  → Logout clears state
```

## Environment Variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `LLM_PROVIDER` | Server | `openai` or `together` |
| `OPENAI_API_KEY` | Server | OpenAI API key |
| `OPENAI_MODEL` | Server | Model ID (default: `gpt-4o`) |
| `VITE_FIREBASE_API_KEY` | Client | Firebase project API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Firebase auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Client | Firebase project ID |

## Deployment (Cloudflare Pages)

1. Connect GitHub repo to Cloudflare Pages
2. Build settings:
   - Build command: `npm run build`
   - Output directory: `dist`
3. Environment variables: set `LLM_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL`
4. For Google sign-in: set `VITE_FIREBASE_*` vars
5. Auto-deploys on push to main branch

## localStorage Keys

| Key | Content |
|-----|---------|
| `kamakal_profile` | User profile (gender, age, height, weight, etc.) |
| `kamakal_log_YYYY-MM-DD` | Daily meal log (Phase 2) |
| `kamakal_weight_log` | Weight history (Phase 2) |
