# BigQuery Release Stream & Tweet Composer

A premium, modern release notes dashboard for Google Cloud BigQuery built with Flask and Vanilla JavaScript/CSS. This application fetches, caches, and parses the official BigQuery release notes Atom feed, splitting updates into individual cards and letting users compose and share updates directly to X/Twitter with live character count metrics.

---

## 🌟 Key Features

*   **Real-time Atom Feed Integration**: Fetches and parses the official Google Cloud BigQuery release notes.
*   **Intelligent Parsing**: Splitting nested updates under `<h3>` HTML headers (Features, Changes, Deprecations, Fixes) into separate, individual cards with unique anchor links.
*   **In-Memory Caching**: Caches parsed updates for 5 minutes (300s TTL) to reduce feed fetching overhead and improve loading performance.
*   **Search & Category Filtering**: Instantly search updates or filter by categories with beautiful HSL-based badges.
*   **Twitter/X Integration**: Compose tweets dynamically with custom emojis and URLs shortened to 23 characters matching Twitter's guidelines, showing a live interactive progress ring.
*   **Dark Mode Glassmorphic Aesthetic**: Designed with glowing background blobs, custom animations, card skeletons, and native modal dialog overlays.

---

## 🏗️ Project Structure

```
bq-releases-notes/
├── static/
│   ├── css/
│   │   └── style.css       # HSL theme variables, animation overlays, and responsive breakpoints
│   └── js/
│       └── app.js          # Core client state, category-to-emoji compiler, and char counter logic
├── templates/
│   └── index.html          # HTML5 layout featuring responsive header, control panel, and tweet dialog
├── app.py                  # Flask server containing fetch_and_parse_feed cache worker and API routes
├── .gitignore              # Ignores python compiled classes, local configurations, and venv/
└── README.md               # Setup directions and architectural documentation
```

---

## 🚀 Setup & Installation

### Prerequisites
Make sure you have **Python 3.8+** installed on your system.

### 1. Clone the repository and navigate to the project directory:
```bash
cd bq-releases-notes
```

### 2. Set up the virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install required dependencies:
```bash
pip install Flask requests beautifulsoup4
```

### 4. Run the development server:
```bash
python app.py
```

The application will start running locally at: **`http://localhost:5000`**

---

## 📚 Technical Implementation Highlights

### Feed Cache & Fallback Strategy
The server in [app.py](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/app.py) handles failures gracefully:
*   Checks if the last fetched time is within `300` seconds (5 minutes TTL).
*   If network errors occur while refreshing, it falls back to the in-memory cache data and passes warning headers to the client.

### Twitter Mockup & URL Calculations
The JavaScript client in [app.js](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/static/js/app.js) correctly tracks remaining character space by treating any link (e.g. `http://` or `https://`) as exactly `23` characters. The character tracking updates dynamically via the `input` event on the textarea, drawing a colorful SVG circle path indicating capacity.
