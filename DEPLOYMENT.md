# 🚀 Deployment Guide

## Vercel Deployment (Recommended)

1. **Push to GitHub**
```bash
git init
git add .
git commit -m "Initial commit: M&A Red-Flag Reviewer MVP"
git branch -M main
git remote add origin https://github.com/yourusername/ma-red-flag-reviewer.git
git push -u origin main
```

2. **Deploy to Vercel**
- Go to [vercel.com](https://vercel.com)
- Import your GitHub repository
- Add environment variable: `GOOGLE_GEMINI_API_KEY`
- Deploy!

## Environment Variables

```bash
GOOGLE_GEMINI_API_KEY=your_gemini_api_key_here
```

## Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create new API key
3. Copy and add to your environment variables

## Local Development

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
npm start
```

## Troubleshooting

- **PDF parsing issues**: Ensure pdf-parse is installed correctly
- **Gemini API errors**: Check your API key and quota
- **Build errors**: Run `npm run build` locally first