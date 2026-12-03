# LedgerFlow — Real-Time Personal Expense Tracker

A modern, responsive personal expense and budget tracking web application built with **React**, **Vite**, **Firebase Authentication (Google Sign-In)**, **Cloud Firestore**, and **Firebase Hosting**.

**Live App:** [https://test-project-55b62.web.app](https://test-project-55b62.web.app)

---

## Highlights & Features

- **Google Sign-In Authentication:** Passwordless sign-in via `GoogleAuthProvider` with automatic popup-blocked redirect fallback and domain-aware error handling.
- **Real-Time Cloud Firestore Sync:** Instant `onSnapshot` synchronization across desktop and mobile devices for both expense entries and user preferences.
- **Per-User Security Isolation:** Hardened `firestore.rules` enforcing UID-scoped read/write access, field whitelisting, length/range validation, and server-timestamp integrity.
- **Interactive Analytics:**
  - Monthly KPI summary cards (Period Spend, Monthly Budget progress bar, Today's Spend, Top Category).
  - Daily and month-over-month spending trend bar chart.
  - Clickable SVG category breakdown donut chart that filters the transaction ledger.
- **Full Expense Management:**
  - Inline **Quick Log** bar for fast daily entries.
  - Add/Edit modal with quick-amount chips, 10 color-coded categories, payment methods (`UPI`, `Credit Card`, `Debit Card`, `Cash`, `NetBanking`), date picker, and notes.
  - Two-step inline delete confirmation to prevent accidental removals.
- **Search, Filter & Export:** Filter by month, search across merchant/note/payment method, filter by category, sort by date or amount, and export filtered records to CSV.
- **Responsive Design & Themes:** Dark and light mode support (`localStorage` persisted), responsive grid layout, and a mobile floating action button.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, CSS Custom Properties
- **Authentication:** Firebase Auth (Google OAuth)
- **Database:** Cloud Firestore
- **Hosting & Security:** Firebase Hosting, Firestore Security Rules
- **Linting:** Oxlint

---

## Firestore Data Model

```text
users/
└── {userId}/
    ├── expenses/
    │   └── {expenseId}
    │       ├── amount: number (> 0)
    │       ├── merchant: string (1–120 chars)
    │       ├── category: string
    │       ├── paymentMethod: string
    │       ├── date: string (YYYY-MM-DD)
    │       ├── note: string (0–140 chars)
    │       ├── createdAtClient: number
    │       ├── timestamp: serverTimestamp
    │       └── updatedAt: serverTimestamp (on edit)
    └── settings/
        └── preferences
            ├── monthlyBudget: number
            ├── currency: "INR" | "USD" | "EUR" | "GBP"
            └── updatedAt: serverTimestamp
```

---

## Project Structure

```text
├── firebase.json              # Firebase Hosting SPA rewrites, headers & Firestore config
├── .firebaserc                # Default Firebase project alias
├── firestore.rules            # Per-user Firestore security & schema validation rules
├── firestore.indexes.json     # Firestore index configuration
├── index.html                 # HTML entry point & fonts
├── public/
│   └── favicon.svg            # Custom LedgerFlow SVG icon
└── src/
    ├── firebase.js            # Firebase app, Auth, Google provider & Firestore init
    ├── constants/
    │   └── categories.js      # Categories, currencies, payment methods & date helpers
    ├── services/
    │   └── expenses.js        # Firestore real-time listeners & CRUD operations
    ├── components/
    │   ├── AuthScreen.jsx     # Landing & Google Sign-In experience
    │   ├── Charts.jsx         # SVG category donut & spending trend bar charts
    │   ├── ExpenseModal.jsx   # Add / Edit expense modal
    │   ├── SettingsModal.jsx  # Monthly budget & currency preferences modal
    │   └── Icons.jsx          # Custom inline SVG icon set
    ├── App.jsx                # Main dashboard, state, filters & CSV export
    └── index.css              # Responsive dark/light theme design system
```

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start the development server:**
   ```bash
   npm run dev
   ```
3. **Lint & build for production:**
   ```bash
   npm run lint
   npm run build
   ```

---

## Deploying to Firebase Hosting

1. **Authenticate with Firebase CLI:**
   ```bash
   npx -y firebase-tools@latest login
   ```
2. **Build and deploy Hosting + Firestore rules:**
   ```bash
   npm run build
   npx -y firebase-tools@latest deploy --only hosting,firestore
   ```
