# DeptPay 🎓

**Multi-Tenant Departmental Receipt Verification, Distribution & Bookkeeping Portal**  
Built for **LAUTECH Engineering & Technology departments** (defaulting to **Chemical Engineering • 300L**) to eliminate WhatsApp DM clutter, prevent manual bookkeeping errors, streamline physical item distribution with QR verification, and generate print-ready PDF lists for course lecturers.

---

## 🚀 Key Features

### For Coursemates (Student Portal)
- **Multi-Departmental Class Routing**: Dedicated class portals via URL slugs (e.g., `/che-300l`, `/mee-300l`, `/cpe-300l`) with dynamic department branding and metadata.
- **Instant Bank Details & 1-Click Copy**: Account number, bank name, account name, and exact amount shown clearly.
- **Client-Side Image Compression**: Automatically compresses mobile receipt screenshots before upload (`browser-image-compression`) for fast submissions over mobile networks.
- **Duplicate Prevention**: Normalizes matric numbers and prevents duplicate pending/approved submissions for the same campaign.
- **"Track Status" Checker**: Students can enter their matric number at any time to check whether their payment is pending, approved, rejected (with reason), or collected.
- **Digital QR Pass & Collected Badge**: Approved payments generate a scannable QR code (`qrcode.react`) for physical item pickup, updating to a **Collected** badge once scanned by the Class Rep.
- **Installable PWA**: Supports mobile home-screen installation with a floating install prompt for Android/desktop and step-by-step instructions for iOS.
- **Celebration Feedback**: Confetti burst and confirmation summary upon submission.

### For Class Reps (Admin Control Center)
- **Protected & Class-Scoped Access**: Reps sign in with Supabase Auth. Data is isolated per `class_id` via Row Level Security (RLS) and profile mapping.
- **Real-Time Collections Metrics**: Displays total verified amount (₦), verified student count, pending queue counter, and collected item count.
- **High-Resolution Receipt Inspector**: View transfer receipts side-by-side with student details.
- **One-Click Approval & Rejection**: Approve with 1 click, or reject with preset reasons (*"Amount mismatch"*, *"Blurry screenshot"*, *"Duplicate reference"*) or custom notes.
- **QR Distribution Scanner**: Built-in camera scanner (`html5-qrcode`) for Distribution Mode—scan a student's QR pass to verify approval status and mark items as collected in real time.
- **Status & Campaign Filtering**: Filter submissions by campaign or status (`All`, `Pending`, `Approved`, `Rejected`, `Collected`) and search by name or matric number.
- **Official PDF Export**: Generate and download a sorted, formatted `.pdf` list (`S/N`, `Matric Number`, `Full Name`) ready for lecturers or the HOD.
- **Campaign Management**: Create new manual, textbook, or association fee campaigns, toggle active status, or remove campaigns.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router v7, Lucide Icons, Canvas Confetti, Vercel Analytics
- **Backend / Database**: Supabase (PostgreSQL, Auth, Storage Buckets, Row Level Security, RPC)
- **PDF & Image Processing**: `jspdf`, `jspdf-autotable`, `browser-image-compression`
- **QR & PWA**: `qrcode.react`, `html5-qrcode`, `vite-plugin-pwa`
- **Build & Tooling**: Vite 8, Oxlint

---

## 📦 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Development Server
```bash
npm run dev
```

> **Note:** When Supabase environment variables are not set, DeptPay runs out-of-the-box in **Demo Mode** using `localStorage` and pre-populated mock data.

### 3. Available Scripts
- `npm run dev` — Start the Vite development server
- `npm run build` — Type-check with `tsc -b` and build the production bundle & PWA service worker
- `npm run lint` — Run Oxlint across the project
- `npm run preview` — Preview the production build locally

### 4. Connect Live Supabase
1. Create a project on [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](./supabase/schema.sql) and [`supabase/002_security_hardening.sql`](./supabase/002_security_hardening.sql) in the Supabase SQL Editor (along with any multi-tenant `classes`/`profiles`/`collected_at` migrations configured in your project).
3. Add your project URL and Anon Key to a `.env` file:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_SUPER_ADMIN_EMAILS=admin1@example.com,admin2@example.com
   ```
4. Restart the Vite server (`npm run dev`).
