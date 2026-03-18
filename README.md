# 🎓 Certificate Portal — Setup Guide
## Supabase + Vercel Deployment

---

## Overview
- **Admin** → CSV upload, bulk generate, share student link
- **Student** → Link తో వెళ్ళి పేరు enter చేసి certificate download

---

## Step 1: Supabase Setup (Database)

### 1.1 Account Create చేయండి
1. https://supabase.com కి వెళ్ళండి
2. **Start your project** → GitHub తో sign up చేయండి (free)

### 1.2 New Project Create చేయండి
1. **New Project** button click చేయండి
2. Fill in:
   - **Name**: `certificate-portal`
   - **Database Password**: strong password పెట్టండి (save చేసుకోండి!)
   - **Region**: `Southeast Asia (Singapore)` — India కి closest
3. **Create new project** click చేయండి (2 minutes వేచి ఉండండి)

### 1.3 Database Tables Create చేయండి
1. Left sidebar లో **SQL Editor** click చేయండి
2. **New query** click చేయండి
3. `supabase-schema.sql` file లోని entire content copy చేసి paste చేయండి
4. **Run** button (Ctrl+Enter) click చేయండి
5. "Success" message వస్తే complete!

### 1.4 API Keys తీసుకోండి
1. Left sidebar లో **Settings** → **API** click చేయండి
2. ఇవి copy చేసుకోండి:
   - **Project URL** → `https://xxxxx.supabase.co`
   - **anon public** key → long string

---

## Step 2: Project Setup (Local)

### 2.1 Prerequisites Install చేయండి
```bash
# Node.js install చేయండి (if not already)
# https://nodejs.org → LTS version download చేయండి
node --version   # v18+ అయి ఉండాలి
```

### 2.2 Project Download & Setup
```bash
# Project folder లోకి వెళ్ళండి
cd certificate-portal

# Dependencies install చేయండి
npm install

# Environment file create చేయండి
cp .env.local.example .env.local
```

### 2.3 Environment Variables Set చేయండి
`.env.local` file open చేసి fill చేయండి:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_ADMIN_PASSWORD=your-secure-password
```

### 2.4 Local లో Test చేయండి
```bash
npm run dev
```
Browser లో http://localhost:3000 open చేయండి.
Admin login చేసి test చేయండి!

---

## Step 3: Vercel Deployment (Live URL)

### 3.1 GitHub లో Upload చేయండి
```bash
# Git init (if not done)
git init
git add .
git commit -m "Initial commit"

# GitHub లో new repository create చేయండి
# https://github.com/new → name: certificate-portal

# Push చేయండి
git remote add origin https://github.com/YOUR_USERNAME/certificate-portal.git
git branch -M main
git push -u origin main
```

### 3.2 Vercel లో Deploy చేయండి
1. https://vercel.com కి వెళ్ళండి
2. **Sign up** → GitHub తో (free)
3. **New Project** click చేయండి
4. GitHub repo `certificate-portal` select చేయండి → **Import**
5. **Environment Variables** section లో add చేయండి:

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | మీ Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | మీ Supabase anon key |
| `NEXT_PUBLIC_ADMIN_PASSWORD` | మీ admin password |

6. **Deploy** click చేయండి
7. 2-3 minutes లో live URL వస్తుంది: `https://certificate-portal-xxx.vercel.app`

---

## Step 4: Usage

### Admin Workflow
1. `https://your-app.vercel.app/admin` కి వెళ్ళండి
2. Password తో login చేయండి
3. **New Batch** → event details fill చేయండి → **Save Batch**
4. **Names tab** → CSV upload లేదా manually add చేయండి
5. **Export tab** → ZIP లేదా PDF download చేయండి
6. **Share Link tab** → student link copy చేసి share చేయండి

### Student Workflow
1. Admin share చేసిన link click చేయండి
   Format: `https://your-app.vercel.app/student?batch=batch-id`
2. పేరు enter చేయండి (CSV లో ఉన్నట్లు exactly)
3. Access code enter చేయండి (if required)
4. Certificate download చేసుకోండి (PNG లేదా PDF)

---

## CSV Format

```csv
Name,Course,Date
Ravi Kumar,Python Workshop,March 2026
Priya Reddy,Python Workshop,March 2026
Suresh Rao,Python Workshop,March 2026
```

- `Name` column — required
- `Course` / `Event` column — optional (auto-fills event name)
- `Date` column — optional (auto-fills date)

---

## Troubleshooting

**"Certificate not found" error:**
→ Name exactly match అవ్వాలి. "Ravi Kumar" ≠ "ravi kumar" (case-insensitive గా search అవుతుంది, but spelling same అయి ఉండాలి)

**Supabase connection error:**
→ `.env.local` లో credentials correct గా ఉన్నాయా check చేయండి
→ Supabase project "Paused" అయి ఉంటే dashboard లో resume చేయండి

**Vercel build failed:**
→ Environment variables అన్నీ add అయ్యాయా check చేయండి
→ `npm run build` locally run చేసి errors చూడండి

---

## Free Tier Limits

| Service | Free Limit |
|---------|-----------|
| Supabase | 500MB database, 2GB bandwidth/month |
| Vercel | 100GB bandwidth/month, unlimited deployments |

చిన్న batches కి (100-500 students) free tier సరిపోతుంది.

---

## Project Structure

```
certificate-portal/
├── pages/
│   ├── index.tsx          # Home page (Admin/Student choice)
│   ├── admin.tsx          # Admin dashboard
│   ├── student.tsx        # Student portal
│   ├── admin.module.css
│   ├── student.module.css
│   └── index.module.css
├── lib/
│   ├── supabase.ts        # Supabase client
│   └── drawCert.ts        # Certificate drawing engine
├── styles/
│   └── globals.css
├── supabase-schema.sql    # Run this in Supabase SQL editor
├── .env.local.example     # Copy to .env.local and fill
└── package.json
```
