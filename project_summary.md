# BigQuery Release Stream Dashboard

A premium, responsive release stream dashboard for tracking and sharing Google Cloud BigQuery updates. This document provides a detailed overview of the system architecture, file structure, design system, and application flows.

---

## 🏗️ Architecture Flow

The following diagram illustrates how release notes are fetched, cached, processed, and consumed by the user interface:

```mermaid
sequenceDiagram
    participant User
    participant Frontend as app.js
    participant Server as app.py
    participant Cache as In-Memory Cache
    participant GCP as Google Cloud Feed

    User->>Frontend: Load Page / Refresh
    Frontend->>Server: GET /api/release-notes
    Server->>Cache: Check Cache Valid?
    alt Cache is valid (Age < 5m)
        Cache-->>Server: Return Cached Notes
    else Cache is invalid / expired
        Server->>GCP: GET bigquery-release-notes.xml
        GCP-->>Server: Return XML Feed
        Server->>Server: Parse XML with ElementTree & BeautifulSoup
        Server->>Cache: Update Cache Data & Timestamp
        Server-->>Frontend: Return Clean JSON Data
    end
    Frontend->>Frontend: Filter & Search updates
    Frontend->>User: Render Feed Cards
    User->>Frontend: Click "Tweet Update"
    Frontend->>User: Open Composer Dialog with live mockup & character metrics
```

---

## 📁 File Structure

Below are the core source files of this application:

*   [app.py](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/app.py): Flask application file containing server logic, cached feed retriever, XML parser, and API endpoints.
*   [templates/index.html](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/templates/index.html): HTML5 semantic markup, accessible widgets including the native `<dialog>` modal, skeleton loaders, and SVG assets.
*   [static/css/style.css](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/static/css/style.css): Styling guidelines, dark theme setup using HSL, animations, responsive layout variables, and custom scrollbars.
*   [static/js/app.js](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/static/js/app.js): DOM interaction, search and filter state managers, character limit tracking, and Tweet draft compilation.

---

## 🎨 Design System & Aesthetics

The UI implements a premium glassmorphic dark mode theme with floating animated backgrounds and dynamic card indicators.

### Color Tokens
*   **Background Base**: `hsl(220, 24%, 6%)` (Deep navy-slate black)
*   **Surface / Cards**: `hsl(220, 18%, 12%)` (Elevated card panels)
*   **Primary Accent**: `hsl(35, 100%, 55%)` (BigQuery orange)
*   **Secondary Accent**: `hsl(217, 89%, 61%)` (Google Cloud blue)

### Category Mapping
Updates are color-coded with visual vertical accent bars:
*   🟢 **Features**: `rgba(52, 168, 83, 0.15)` background with success green text and side accent.
*   🟡 **Changes**: `rgba(251, 188, 5, 0.15)` background with warning yellow text and side accent.
*   🔴 **Deprecations**: `rgba(234, 67, 53, 0.15)` background with error/danger red text and side accent.
*   🔵 **Fixes**: `rgba(66, 133, 244, 0.15)` background with accent blue text and side accent.
*   ⚪ **Generic Updates**: Gray background and neutral accent.

---

## ⚙️ Core Application Logic

### XML Parsing & Normalization
The server function [fetch_and_parse_feed](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/app.py#L30) splits single Atom feed entries into multiple granular update cards based on internal `<h3>` HTML headers:
1.  Downloads raw XML from `https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`.
2.  Extracts individual `<entry>` tags.
3.  Utilizes `BeautifulSoup` to scan the markup for `<h3>` categories (e.g. *Feature*, *Changed*).
4.  Groups subsequent sibling tags until the next header, formatting unique anchor IDs (`June_23_2026_1`).
5.  Strips HTML to create `raw_text` strings optimized for character length constraint checking.

### Tweet Length Analytics
On the client side, [updateCharCounter](file:///home/miracle/Documents/Google%20%20Agent%20Engineering/agy-cli-projects/bq-releases-notes/static/js/app.js#L216) computes character lengths according to Twitter/X's shortened URL policies:
*   Matches and counts all links inside the textarea as exactly `23` characters.
*   Animates an SVG circular progress ring based on the fraction of the 280-character limit.
*   Disables submission and highlights warning text when limits are exceeded.
