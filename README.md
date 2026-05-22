# 🎓 Syllabot — AI-Powered Academic Companion

[![React Version](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![Dexie.js](https://img.shields.io/badge/Dexie.js-IndexedDB-3178c6?logo=javascript&logoColor=white)](https://dexie.org/)
[![Gemini AI](https://img.shields.io/badge/Gemini_AI-Google_Studio-4285f4?logo=google-gemini&logoColor=white)](https://aistudio.google.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Syllabot is a next-generation, premium academic companion designed to help university students organize their studies, track syllabus progress, build study schedules, manage assignments, interact with an AI tutor, and optimize exam revision using Google's Gemini AI. 

Built with a stunning, modern dark-mode design system featuring glassmorphism, tailored HSL colors, smooth micro-animations, and responsive layouts, Syllabot makes managing university studies both effortless and beautiful.

---

## 💫 Core Pillars

- **Offline-First & Local-First**: Backed by IndexedDB (Dexie.js) to persist your syllabus, check-ins, study plans, notes, and chat logs right on your device.
- **AI-Augmented Workflows**: Leverage Google's Gemini AI to parse syllabus structures, resolve timetable slots, synthesize custom study plans, and generate summary notes.
- **Premium User Interface**: Implemented entirely in vanilla CSS (no Tailwind wrappers) using custom glassmorphic panels, vivid color styling, and premium typography.
- **Gamified Achievements**: Reward consistency and milestone progression with interactive trophy badges and unlocked milestones.

---

## ✨ Features

### 🚀 New & Enhanced Features
*   **🏆 Gamified Achievements**: Tracks milestone completions (e.g. subjects added, topics finished, assignment submissions, notes generated, tutor chats) inside a live query framework. Unlocked badges glow dynamically with custom HSL borders and trophy pulse animations.
*   **⏳ Pomodoro Focus Timer**: An upgraded circular focus timer that replaces traditional stopwatches. Provides Work (25m), Short Break (5m), and Long Break (15m) modes. Features a smooth SVG circle progress indicator, skip controls, and an **offline-safe synthesized chime** generated via the Web Audio API. Completing a focus session automatically logs study minutes and increments study streaks.

### 📋 Main Platform Capabilities
*   **🔐 Credentials Authentication**: Direct client-side registration (collecting Name, Gender, Semester, etc.) and credential-based login supporting multiple local profiles.
*   **📊 Smart Dashboard**: A command center checking off weekly goals, overall syllabus percentage completion, study streak fires, upcoming assignments, and exam priorities.
*   **📅 Timetable Manager**: AI-assisted slot resolver that converts raw class schedule text (like "B2", "L22", "Room 403") into a clean, interactive weekly timetable grid.
*   **📚 Syllabus Tracker**: Structure course syllabi into subjects and sub-topics, allowing quick manual additions or automated Gemini parsing from copy-pasted text.
*   **📝 Post-Class Check-in**: Log daily lectures, auto-align class coverage with syllabus items, and instantly mark completed concepts in the tracker.
*   **🔮 Study Planner**: After 9:00 PM, Syllabot offers an AI generator that evaluates syllabus gaps, streaks, and upcoming deadlines to customize a nightly study plan.
*   **📂 Assignment Tracker**: Log homework items, track progress states, and utilize helper cards for brainstorming, outlining, or debugging.
*   **💬 AI Tutor**: A context-aware chatbot initialized with your actual syllabus contents, enabling deep questions on any module.
*   **⚡ AI Notes Generator**: Instant generation of clear markdown reference notes and summary lists directly from any syllabus topic.
*   **⚙️ Settings Panel**: Reset local database states, toggle mock schedules, manage profile configurations, and configure custom Gemini API keys.

---

## 🏗️ Architecture & Data Flow

Syllabot utilizes an offline-first architecture. The local React application drives state reactivity via **Dexie Live Queries** directly against the browser's IndexedDB, while sending requests to Google's Gemini API for prompt synthesis when online.

```mermaid
graph TD
    User([Student User]) -->|Interacts| UI[React UI / Components]
    UI -->|CSS / Transitions| Theme[HSL Glassmorphism System]
    UI -->|useLiveQuery| DB[(IndexedDB / Dexie.js)]
    UI -->|API Requests| Gemini[Gemini AI Service]
    Gemini -.->|Syllabus & Timetable Parsers| UI
    Gemini -.->|Personalized Study Plans| UI
    Gemini -.->|AI Tutor Chat Context| UI
    DB -->|Local Persistence| UI
    UI -->|Audio Context| Synth[Web Audio Synth Chime]
```

---

## 📁 Directory Structure

```text
Syllabot/
├── public/                  # Static assets & SVG icon sprites
├── src/
│   ├── components/
│   │   └── layout/
│   │       └── Sidebar.jsx  # Responsive navigation sidebar
│   ├── context/
│   │   └── AppContext.jsx   # Shared React Context for state management
│   ├── pages/
│   │   ├── Achievements.jsx # Gamified achievements and badge grid
│   │   ├── AiTutor.jsx      # AI Tutor chatbot interface
│   │   ├── Assignments.jsx  # Assignment tracker with helper prompt cards
│   │   ├── Auth.jsx         # Custom register & login forms
│   │   ├── CheckIn.jsx      # Post-class log-in sheet
│   │   ├── Dashboard.jsx    # Overview, progress metrics, and streaks
│   │   ├── ExamCountdown.jsx# Target exam dates & revision logic
│   │   ├── Notes.jsx        # AI notes generation pane
│   │   ├── Settings.jsx     # Profile & Gemini API configuration
│   │   ├── StudyPlan.jsx    # Nightly study scheduler & Pomodoro timer
│   │   ├── Syllabus.jsx     # Course organizer and module listing
│   │   └── Timetable.jsx    # Dynamic weekly slot view
│   ├── App.jsx              # Main App layout & route protection
│   ├── db.js                # IndexedDB database schema and initializer
│   ├── index.css            # Global CSS variables, utility classes, and glassmorphism styling
│   └── main.jsx             # React DOM bootstrap entrypoint
├── test_app.js              # Puppeteer End-to-End Test Suite
├── eslint.config.js         # ESLint configuration
├── vite.config.js           # Vite configuration
├── package.json             # App dependencies & scripts
└── README.md                # Documentation (this file)
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [npm](https://www.npmjs.com/) (installed automatically with Node.js)

### 1. Clone the Repository
```bash
git clone https://github.com/dheeraj0677/Syllabot.git
cd Syllabot
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Run the Development Server
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

### 4. Setup Gemini AI Integration
To unlock full AI features:
1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. Navigate to **Settings** within the Syllabot application.
3. Paste your key into the **Gemini API Key** field and click **Save**.
*(Note: A built-in fallback key is included for testing purposes, but your custom key is recommended for rate limits and privacy).*

---

## 🧪 Verification & Testing

Syllabot includes a comprehensive End-to-End (E2E) testing script using **Puppeteer** to validate the entire workflow (Registering, Logging In, Adding Subjects, AI Syllabus Copy-Paste Parsing, Timetable Slots Generation, Study Planner, Assignment helpers, Tutor Chat, and Settings save).

1. Ensure the development server is running in the background (`npm run dev`).
2. Run the test script:
   ```bash
   node test_app.js
   ```
3. The script will output step-by-step console statements and store test screenshots (like `01_auth_page.png` through `20_settings_loaded.png`) in the temporary folder.

---

## 🗺️ Project Roadmap

- [x] **Add Gamified Achievements Page**: Add unlocked milestone cards and dynamically computed study badges.
- [x] **Pomodoro Timer Upgrade**: Refactor stopwatch count into an SVG circular ring countdown with Web Audio synth ping.
- [ ] **Multi-device Database Sync**: Add optional WebRTC or cloud synchronization layer for multiple student devices.
- [ ] **Subject Recommendations**: Suggest study resources (YouTube playlists, textbooks) using Gemini matching.
- [ ] **Desktop Native Wrapper**: Wrap the application with Electron/Tauri for native system notifications.

---

## 🧑‍💻 Author

Created with ❤️ by **Dheeraj**
- GitHub: [@dheeraj0677](https://github.com/dheeraj0677)

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
