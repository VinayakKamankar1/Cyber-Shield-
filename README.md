# Cyber Shield - Advanced URL Security Analyzer

A production‑level cybersecurity URL analyzer that uses AI‑based threat intelligence (Google Safe Browsing) blended with heuristic scoring to detect phishing, malware, and suspicious URLs.

## Features

- **Real‑time URL Analysis**: Enter any URL to get instant security scores.
- **AI‑Powered Detection**: Integrates Google Safe Browsing API for up‑to‑date threat intelligence.
- **Heuristic Scoring**: Analyzes URL patterns, domain age, SSL validity, and redirects.
- **Blended Threat Scores**: Combines AI and heuristic signals for accurate phishing/malware/suspicious scores.
- **Evaluation Metrics**: Batch evaluation with Precision, Recall, F1, ROC‑AUC, and per‑URL results.
- **Scan History**: Locally persists previous scans for review.
- **Modern UI**: Responsive React frontend with TailwindCSS and Chart.js visualizations.

## Tech Stack

- **Frontend**: React, React Router, TailwindCSS, Chart.js, Heroicons
- **Backend**: Node.js, Express, Axios
- **APIs**: Google Safe Browsing Lookup API
- **Data**: LocalStorage for scan history

## Quick Start

### Prerequisites

- Node.js 18+
- Google Safe Browsing API key (set in `server/.env`)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/VinayakKamankar1/Cyber-Shield-.git
   cd Cyber-Shield-
   ```

2. Install dependencies (root script installs both client and server):
   ```bash
   npm install
   ```

3. Set your Google Safe Browsing API key in `server/.env`:
   ```
   GOOGLE_SAFE_BROWSING_API_KEY=your_key_here
   ```

4. Run both frontend and backend:
   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:3000
   - Backend: http://localhost:5000

### Usage

1. Open http://localhost:3000
2. Enter a URL and click **Analyze**
3. Review threat scores, reasons, and recommendations
4. Use the **Metrics** page to evaluate labeled datasets

## Project Structure

```
Cyber-Shield-/
├─ client/          # React frontend
│  ├─ src/
│  │  ├─ components/
│  │  ├─ pages/
│  │  └─ api.js
├─ server/          # Express backend
│  ├─ server.js
│  └─ .env
├─ package.json     # Root scripts to run both
└─ README.md
```

## API Endpoints

- `POST /api/analyze` – Analyze a single URL
- `POST /api/evaluate` – Batch evaluation with metrics

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## License

MIT License — see LICENSE file for details.

## Disclaimer

This tool is for educational and demonstration purposes. Always verify URLs through multiple security channels before making trust decisions.
