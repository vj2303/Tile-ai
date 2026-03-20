# Tiles Shop Assistant 🏠

AI-powered customer assistant for your tiles shop — supports **Hindi, Marathi & English** using OpenAI GPT-4o mini.

## Features
- Chat in Hindi, Marathi, or English
- Voice input (mic button) + text-to-speech responses
- Quick question buttons for common queries
- Product catalogue + pricing built-in
- Fully responsive — works great on a shop tablet

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Add your OpenAI API key
Create a `.env.local` file (already included as template):
```
OPENAI_API_KEY=sk-your-key-here
```
Get your key at: https://platform.openai.com/api-keys

### 3. Run locally
```bash
npm run dev
```
Open http://localhost:3000

### 4. Build for production (tablet deployment)
```bash
npm run build
npm start
```

## Customize Your Catalogue

Edit `lib/config.ts` to update:
- Your actual tile brands and prices
- Current offers and discounts
- Product descriptions

## Project Structure
```
tiles-assistant/
├── app/
│   ├── api/chat/route.ts   ← GPT API call (server-side)
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   └── TilesAssistant.tsx  ← Main chat UI
├── lib/
│   └── config.ts           ← Prompts, catalogue, translations
└── .env.local              ← Your OpenAI API key (never commit this!)
```

## Cost
GPT-4o mini is very affordable — roughly ₹0.10–0.20 per 100 conversations.
