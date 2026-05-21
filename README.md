# 🎓 Syllabot — AI-Powered Academic Companion

Syllabot is a next-generation, premium academic companion designed to help students organize their academic life, track syllabus progress, build study schedules, solve assignments, interact with an AI tutor, and optimize their preparation using Google's Gemini AI. 

Built with a stunning, modern dark-mode aesthetic featuring HSL tailored colors, glassmorphism, smooth micro-animations, and a highly responsive design, Syllabot makes managing university studies effortless and beautiful.

---

## ✨ Features

| Feature | Description |
| :--- | :--- |
| **🔐 Credentials Auth** | Multi-device support with direct registration (asking for Name, Gender, Semester, etc.) and credentials-based login. |
| **📊 Smart Dashboard** | A visual command center tracking weekly study goals, course syllabus progress, streak counting, upcoming exams, and active assignments. |
| **📋 Timetable Manager** | Auto-resolves class timetable slots (such as B2, L22, Room details) from uploaded or copy-pasted course syllabus text using AI. |
| **📚 Syllabus Tracker** | Manages subject lists, tracks percentage completion of syllabus modules, and supports manual or AI-assisted parsing of syllabus topics. |
| **📝 Post-Class Check-in** | Log what was covered in class each day, tracking alignment with syllabus topics and marking finished items automatically. |
| **🌙 Nightly Study Planner** | Generates a daily personalized 1-3 hour study plan after 9 PM based on syllabus gaps, upcoming assignments, and exam countdowns. |
| **📂 Assignment Manager** | Tracks deadlines, assignments, and provides an AI-powered tutor to help solve, outline, or debug problems. |
| **💬 AI Tutor Chat** | An interactive chat companion context-aware of your uploaded course syllabus, allowing you to ask questions about any topic. |
| **⏳ Exam Countdown** | Add exam dates; the system auto-prioritizes your revision checklist and highlights urgent subjects. |
| **⚡ Notes Generator** | Instantly generates markdown summaries, reference notes, and study material per syllabus topic using Gemini. |
| **⚙️ Settings Panel** | Manage profile details, toggle mock timetable states, customize study preferences, and input custom Gemini API keys. |

---

## 🛠️ Technology Stack

- **Frontend Core**: React 19 + Vite (Fast HMR)
- **Styling**: Vanilla CSS (Tailored HSL variables, glassmorphic UI, responsive layouts, dynamic interactive states, and custom transitions)
- **Local Database**: IndexedDB managed via [Dexie.js](https://dexie.org/) (Offline-first architecture, local data persistence across page reloads)
- **AI Engine**: Google Gemini API (via custom integration supporting text parsing, reasoning, tutor queries, and schedule optimization)
- **Testing**: E2E Automation using Puppeteer

---

## 📁 Directory Structure

```text
Syllabot/
├── public/                  # Static assets & SVG icon sprites
├── src/
│   ├── components/
│   │   └── layout/
│   │       └── Sidebar.jsx  # Side navigation bar (Responsive layout)
│   ├── context/
│   │   └── AppContext.jsx   # Shared React Context for state management
│   ├── pages/
│   │   ├── AiTutor.jsx      # AI Tutor chatbot interface
│   │   ├── Assignments.jsx  # Assignment tracker with helper prompt cards
│   │   ├── Auth.jsx         # Custom register & login forms
│   │   ├── CheckIn.jsx      # Post-class log-in sheet
│   │   ├── Dashboard.jsx    # Overview, progress metrics, and streaks
│   │   ├── ExamCountdown.jsx# Target exam dates & revision logic
│   │   ├── Notes.jsx        # AI notes generation pane
│   │   ├── Settings.jsx     # Profile & Gemini API configuration
│   │   ├── StudyPlan.jsx    # Nightly study scheduler (generates after 9 PM)
│   │   ├── Syllabus.jsx     # Course organizer and module listing
│   │   └── Timetable.jsx    # Dynamic weekly slot view
│   ├── App.jsx              # Main App layout & route protection
│   ├── db.js                # IndexedDB database schema and initializer
│   ├── index.css            # Global CSS variables, utility classes, and glassmorphism styling
│   └── main.jsx             # React DOM bootstrap entrypoint
├── test_app.js              # Complete Puppeteer End-to-End Test Suite
├── eslint.config.js         # ESLint configuration
├── vite.config.js           # Vite configuration
├── package.json             # App dependencies & scripts
└── README.md                # Documentation (this file)
```

---

## 🚀 Setup & Installation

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
To unlock full AI capabilities (Syllabus parsing, Tutor chat, Nightly Study plans, etc.):
1. Obtain an API key from Google AI Studio.
2. Go to **Settings** in the Syllabot app.
3. Paste your key into the **Gemini API Key** field and click **Save**.
*(Note: A built-in fallback key is included for testing purposes, but your custom key is recommended for rate limits and privacy).*

---

## 🧪 Running Automated Tests

Syllabot includes a robust E2E testing script using **Puppeteer** to validate the entire workflow (Registering, Logging In, Adding Subjects, AI Syllabus Copy-Paste Parsing, Timetable Slots Generation, Study Planner, Assignment helpers, Tutor Chat, and Settings save).

1. Ensure the development server is running in the background (`npm run dev`).
2. Run the test script:
   ```bash
   node test_app.js
   ```
3. The script will output step-by-step console statements and store test screenshots (like `01_auth_page.png` through `20_settings_loaded.png`) in the temporary folder.

---

## 🧑‍💻 Author

Created with ❤️ by **Dheeraj**
- GitHub: [@dheeraj0677](https://github.com/dheeraj0677)
