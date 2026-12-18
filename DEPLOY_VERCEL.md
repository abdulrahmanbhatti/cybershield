# CyberShield ko Vercel par Deploy karna (Roman Urdu Guide)

CyberShield ek hi Vercel project mein deploy hoga:

- **React frontend** → Vercel static hosting (`frontend/dist`)
- **Flask backend** → Python serverless function (`api/index.py`)
- Frontend `/api/...` calls same domain par jati hain, is liye CORS ka masla nahi hota.

Root mein `vercel.json` pehle se bana hua hai jo build, output aur rewrites
(`/api/*` → Flask, baqi sab → React SPA) khud handle karta hai.

---

## Step 1: GitHub par upload karo

1. ZIP extract karo. Extracted `cybershield` folder ke **andar** wali tamam
   files/folders GitHub repo ki root mein honi chahiyein — yani repo kholne par
   `vercel.json`, `api`, `backend`, `frontend`, `requirements.txt` seedha nazar
   aayein. Poora `cybershield` folder ek aur folder ke andar mat dalna.
2. GitHub par naya repository banao (maslan `cybershield`), **Add file →
   Upload files** se sab upload kar do, ya Git se push kar do.
3. `.env` file upload **nahi** karni (`.gitignore` usay rokta hai). Sirf
   `.env.example` jayegi, woh theek hai.

## Step 2: Vercel mein import karo

1. [vercel.com](https://vercel.com) → **Add New… → Project** → apna GitHub
   repo **Import** karo.
2. Settings ye rakho (zyada tar `vercel.json` se khud aa jayengi):
   - **Framework Preset:** Other
   - **Root Directory:** `./` (repo ki root, change nahi karna)
   - **Install Command:** `cd frontend && npm install`
   - **Build Command:** `cd frontend && npm run build`
   - **Output Directory:** `frontend/dist`
3. Deploy dabane se pehle **Environment Variables** add karo (Step 3), phir
   **Deploy** dabao.

## Step 3: Environment Variables (Vercel → Settings → Environment Variables)

| Variable | Value | Zaroori? |
|---|---|---|
| `SECRET_KEY` | lambi random string (khud banao, kisi ko mat batao) | **Haan** |
| `JWT_SECRET_KEY` | ek aur lambi random string | **Haan** |
| `ADMIN_NAME` | tumhara naam | Admin chahiye to haan |
| `ADMIN_EMAIL` | admin login email | Admin chahiye to haan |
| `ADMIN_PASSWORD` | kam az kam 8 characters ka strong password | Admin chahiye to haan |
| `EXPOSE_RESET_TOKEN` | `true` sirf demo ke liye; asal use mein `false` ya bilkul mat lagao | Nahi |
| `DATABASE_URL` | Postgres connection string (permanent data ke liye) | Nahi, lekin recommended |
| `CORS_ORIGINS` | sirf tab jab frontend kisi aur domain par ho | Nahi |

Random key banane ke liye apne computer par ye chala sakte ho:
`python -c "import secrets; print(secrets.token_hex(32))"`

**Admin account:** Vercel par shell/CLI nahi milta, is liye `create-admin`
command wahan nahi chal sakta. Is ka hal ye hai ke agar `ADMIN_EMAIL` aur
`ADMIN_PASSWORD` environment variables set hon to pehli request par admin
account khud ban jata hai. Phir usi email/password se login kar lo.

## Step 4: Deploy ke baad check karo

1. Vercel jo link de (maslan `https://cybershield-xyz.vercel.app`) woh kholo.
2. `https://tumhara-link.vercel.app/api/health` kholo — `{"status":"ok"}`
   aana chahiye. Is ka matlab Flask backend chal raha hai.
3. Site par register/login karke koi tool (maslan Password Checker) test karo.
4. Admin env vars lagaye thay to admin email se login karke Admin Panel dekho.

Agar kuch change karo to GitHub par push kar do — Vercel khud dobara deploy
kar dega. Environment variable change karne ke baad **Deployments → Redeploy**
karna parta hai.

---

## Zaroori limits (sachai se samajh lo)

- **SQLite data permanent nahi hai.** Vercel par database `/tmp` mein banta
  hai jo temporary hai — cold start ya redeploy par registered users, activity
  history aur quiz results **reset ho sakte hain**. University demo ke liye ye
  theek hai, lekin asal/permanent use ke liye `DATABASE_URL` mein Postgres
  (Neon, Supabase ya Vercel Postgres — free tiers milte hain) lagao. Code
  Postgres ko support karta hai, tables khud ban jati hain.
- **Pehli request slow ho sakti hai** (serverless cold start), khaas taur par
  QR tool ki wajah se OpenCV load hota hai. Ye normal hai.
- **File upload limit:** Vercel serverless request body ki limit ki wajah se
  bohat bari files (lagbhag 4.5 MB se zyada) File Hash/QR tool par fail ho
  sakti hain, halanke local par 10 MB tak chalta hai.
- **Password reset email nahi jati** (email server nahi hai). Demo mein
  `EXPOSE_RESET_TOKEN=true` lagane se reset token screen par dikh jata hai —
  lekin ye asal users ke liye safe nahi, demo ke baad hata dena.
- Rate limiting aur logout blocklist memory mein hain; serverless par har
  instance ki apni memory hoti hai, is liye ye best-effort hain.

## Local par chalana (pehle jaisa hi)

Backend: `cd backend` → venv → `pip install -r requirements.txt` →
`python run.py` (port 5000). Frontend: `cd frontend` → `npm install` →
`npm run dev` (port 5173). Tafseel `README.md` mein hai.
