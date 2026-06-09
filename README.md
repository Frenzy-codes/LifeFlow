# 🩸 LifeFlow — Premium Blood Donation & Directory Platform

LifeFlow is a modern, responsive, and offline-resilient web application designed to connect blood donors, recipients, hospitals, and camp organizers. Built with **React**, **TypeScript**, **Supabase**, and styled with custom premium **Tailwind CSS**, it features E2E automated test coverage and interactive widgets.

🌐 **Production Link**: [https://life-flow-amber-ten.vercel.app/](https://life-flow-amber-ten.vercel.app/)

---

## ✨ Core Features

### 🎮 1. Interactive Blood Compatibility Calculator
* **Recipient & Donor Views**: Toggle between **"Can Receive From"** and **"Can Give To"** perspectives.
* **Smart Antigens Visualization**: Interactively select any blood type grid button to highlight compatible matches with a red pulsing glow.
* **Educational Explanations**: Understand ABO/Rh antigen relationships (e.g., O- as the Universal Donor and AB+ as the Universal Recipient).

### 🏆 2. Donor Gamification & Badges
* **Milestone Achievements**: Unlock celebratory badges on your profile based on your donation contributions:
  * 💧 **First Drop**: Awarded upon your first pledge or donation.
  * ❤️ **Life Saver**: Awarded for completing 3 or more donations.
  * 🏆 **LifeFlow Hero**: Awarded for 5 or more donations.
  * ⭐ **Universal Champion**: Awarded to O- donors with a history of saving lives (3+ donations).
* **Locked/Unlocked States**: Unlocked badges glow dynamically with red/green gradient borders; locked badges remain in grayscale with a lock indicator.

### 🚨 3. Live Emergency Request & Pledge Board
* **Split Layout Dashboard**: Submit new blood requests on the left, and view active emergency requests on the right.
* **Real-time Progress Bars**: Track the percentage of units pledged versus needed.
* **One-Click Pledges**: Log a pledge to instantly increment the progress bar, generate a celebration toast, update your profile stats, and record a completed appointment in your donation history.

### 🗺️ 4. Interactive Camp Hosting & OSM Mapping
* **Dynamic Maps**: OpenStreetMap (via Leaflet) plots approved database camps alongside your locally created camps.
* **Camp Organizer Dashboard**: Host new camp drives with detailed location geocoding, contact details, and dates. View and track your hosted camps directly inside the Profile tab.

### 💾 5. Offline Resiliency & Caching Layer
* **Supabase Local Storage Fallbacks**: If the database is unreachable, all personal details, donor opt-ins, scheduled appointments, hosted camps, and pledges fallback to a local storage transactional cache. They are automatically merged once connectivity resumes.

---

## 🛠️ Technology Stack

* **Frontend**: React 18, TypeScript, Vite, React Router DOM v6
* **Database & Auth**: Supabase (PostgreSQL, Row-Level Security, Auto-Profile Triggers)
* **Styling**: Tailwind CSS, Radix UI primitives, Lucide React icons
* **Testing**: Puppeteer (E2E headless browser testing)
* **Maps**: Leaflet & React-Leaflet v4 (React 18 compatible)

---

## 🚀 Local Development Setup

### 1. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 2. Run Locally
```bash
npm run dev
```
The local server will spin up at [http://localhost:8080](http://localhost:8080).

### 3. Run Automated E2E Tests
To execute E2E headless Puppeteer tests (calculators, registration, profile settings, and pledge boards):
```bash
node scratch/test_automation.js
```
The results will be written to `scratch/test_report.json`.

---

## 💾 Supabase Database Setup

To hook the project up to your custom Supabase backend:

1. **Paste SQL Script**:
   Go to your **Supabase Dashboard** -> **SQL Editor** -> **New Query**, copy the contents of the [`supabase/supabase_setup.sql`](/supabase/supabase_setup.sql) file, and click **Run**.
   *This creates all tables (`profiles`, `donors`, `appointments`, `blood_donation_camps`, `blood_requests`, `feedback`, `blood_inventory`, `testimonials`), sets up Row Level Security (RLS) policies, seeds data, and registers an auth trigger to automatically create profiles on user sign-up.*

2. **Configure API Keys**:
   Open [`src/integrations/supabase/client.ts`](/src/integrations/supabase/client.ts) and add your project keys:
   ```typescript
   const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
   const SUPABASE_PUBLISHABLE_KEY = "YOUR_SUPABASE_ANON_PUBLIC_KEY";
   ```

---

## ☁️ Deployment

This project is optimized for deployment on **Vercel**:
* **SPA Routing Rules**: Configured inside [`vercel.json`](/vercel.json) to redirect all page refreshes (`/*`) to `index.html` to prevent 404 errors.
* **Auto-deployments**: Link your GitHub repository to Vercel for continuous integration and deployments on every push.
