# Chief of Staff — AI Executive Operating System

## Deploy to Vercel in 5 minutes:

1. Push this folder to a GitHub repo
2. Go to vercel.com → New Project → Import repo
3. Set environment variable: `VITE_ANTHROPIC_API_KEY` = your Anthropic API key
4. Deploy

## Local development:
```bash
npm install
npm run dev
```

## Environment:
- VITE_ANTHROPIC_API_KEY — Required for AI generation and chat

## Stack:
- React 18 + Vite
- Claude API (Sonnet 4)
- Web Audio API (onboarding music)
- No external UI libraries
