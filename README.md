# GridPulse SA — South African Energy Grid Analytics

An end-to-end **Python ETL, SQLite relational modeling, and interactive Business Intelligence (BI) web portal** built to analyze South African power grid load shedding events, regional downtime distribution, and megawatt curtailment trends.

**[View Live Dashboard on GitHub Pages](https://github.io)**

---

## Project Overview

South Africa's national power grid experiences complex regional and seasonal load shedding patterns across nine provinces and multiple severity stages. **GridPulse SA** demonstrates how raw operational telemetry is ingested, validated, transformed into a normalized SQLite database using SQL aggregations, and surfaced through an interactive executive web dashboard.

### Key Capabilities
* **Automated Python 3.12 ETL Pipeline:** Generates, cleans, validates, and structures 360+ multi-provincial outage records into a relational SQLite database (`data/grid_analytics.db`).
* **SQL-Driven Analytical Aggregations:** Executes `GROUP BY`, `AVG`, `SUM`, and `MAX` queries across provincial, monthly, and load shedding stage dimensions to export `web/dashboard_data.json`.
* **Interactive Cross-Filtering UI:** Zero-dependency SVG and CSS visualization engine supporting real-time filtering via province tabs, dropdown selector, clickable bar chart columns, and interactive ledger rows.

---

## System Architecture

```text
+--------------------------+      +--------------------------+      +--------------------------+

|  1. Data Generation      |      |  2. Python & SQLite ETL  |      |  3. Static BI Frontend   |
|  scripts/generate_data.py| ---> |  scripts/etl_pipeline.py | ---> |  web/ (HTML / CSS / JS)  |
|  - 360 Grid Event Logs   |      |  - Schema & Validation   |      |  - KPI Summary Strip     |
|  - 9 SA Provinces        |      |  - SQL Aggregations      |      |  - Spline & Bar Charts   |
|  - Stages & MW Shed      |      |  - JSON Export           |      |  - GitHub Pages Hosted   |
+--------------------------+      +--------------------------+      +--------------------------+
```

---

## Tech Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Data Engineering & ETL** | Python 3.12, `sqlite3`, `csv`, `json`, `datetime` |
| **Database & Querying** | SQLite Relational Schema, SQL Aggregations (`GROUP BY`, `ROUND`, `COUNT`) |
| **Frontend & Visualization** | Semantic HTML5, Modern CSS3 (Grid, Flexbox, `conic-gradient`), Vanilla JavaScript (ES6+), Custom SVG & CSS Charts |
| **CI/CD & Hosting** | Git, GitHub Actions, GitHub Pages |

---

## Repository Structure

```text
sa-energy-grid-analytics/
├── .github/
│   └── workflows/
│       └── deploy.yml           # Automated GitHub Pages CI/CD pipeline
├── data/
│   └── grid_analytics.db        # Normalized SQLite analytical database
├── scripts/
│   ├── generate_data.py         # Synthetic SA energy grid telemetry generator
│   └── etl_pipeline.py          # Extract, Transform, Load & SQL aggregation script
├── web/
│   ├── index.html               # SaaS-styled BI portal structure
│   ├── styles.css               # Responsive editorial & dashboard styling
│   ├── app.js                   # Interactive charts & cross-filtering state engine
│   └── dashboard_data.json      # Aggregated analytical payload served to frontend
└── README.md
```

---

## Running Locally

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd sa-energy-grid-analytics
   ```

2. **Run the Python + SQLite ETL pipeline:**
   ```bash
   python scripts/generate_data.py
   python scripts/etl_pipeline.py
   ```

3. **Launch the local web server:**
   ```bash
   python -m http.server 8000 --bind 127.0.0.1 -d web
   ```
   Open `http://127.0.0.1:8000` in your browser.

---

## Author

**Sechaba Bokang Molebatsi**  
Junior Software Developer & Data Analyst • Bloemfontein, South Africa  
* **Qualifications:** NQF Level 5 Occupational Certificate: Software Developer (SAQA ID 118707)
* **Certifications:** Microsoft Certified: Azure Fundamentals (AZ-900) • Microsoft Certified: Azure Data Fundamentals (DP-900) • Cisco Data Analytics Essentials
