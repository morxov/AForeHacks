# 🚨 M&A Red-Flag Reviewer

> **AI-Powered M&A Agreement Analysis for Legal Teams**

Automatically analyze merger and acquisition agreements, detect risky clauses, and generate lawyer-ready reports in seconds.

![Demo](https://img.shields.io/badge/Status-MVP%20Ready-green)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Gemini](https://img.shields.io/badge/AI-Google%20Gemini-orange)

## ✨ Features

- 📄 **PDF Upload & Analysis** - Drop in any M&A agreement PDF
- 🤖 **AI-Powered Detection** - Uses Google Gemini to identify key clauses
- 🚨 **Risk Assessment** - Color-coded risk levels (🟢🟠🔴)
- 📊 **Visual Dashboard** - Clear risk distribution and findings
- 📋 **Detailed Reports** - Clause-by-clause analysis with recommendations
- ⚡ **Fast Processing** - Results in 30-60 seconds

## 🚀 Quick Start

1. **Clone & Install**
```bash
git clone <your-repo-url>
cd ma-red-flag-reviewer
npm install
```

2. **Set up Gemini API**
```bash
cp .env.example .env.local
# Add your GOOGLE_GEMINI_API_KEY
```

3. **Run Development Server**
```bash
npm run dev
```

4. **Open** http://localhost:3000

## 🎯 What It Analyzes

- ✅ **Indemnification clauses**
- ✅ **Termination rights**
- ✅ **Material adverse changes**
- ✅ **Representations & warranties**
- ✅ **Closing conditions**
- ✅ **Breakup fees**
- ✅ **Missing critical clauses**
- ✅ **One-sided terms**
- ✅ **Regulatory risks**

## 🏗️ Tech Stack

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS
- **AI**: Google Gemini Pro API
- **PDF Processing**: pdf-parse
- **Deployment**: Vercel-ready

## 📱 User Flow

```
Upload PDF → AI Analysis → Risk Dashboard → Download Report
    ↓            ↓              ↓             ↓
  30sec       30-60sec     Instant      JSON/CSV
```

## 🔧 API Endpoints

- `POST /api/analyze` - Upload PDF and get analysis
- `POST /api/test-gemini` - Test Gemini integration

## 🚀 Deployment

Deploy to Vercel in one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/ma-red-flag-reviewer)

## 📄 License

MIT License - Built for hackathons and legal innovation!