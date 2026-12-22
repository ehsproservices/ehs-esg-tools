# EHS Dashboard — by EHSPro Services

A professional, ready-to-use **Environment, Health & Safety (EHS) dashboard** for logging, tracking and reporting safety performance. Built with plain HTML, CSS and JavaScript — no installation, no build step, no server needed.

> **Live use:** open `index.html` in any modern browser, or publish this folder with GitHub Pages (Settings → Pages → Deploy from branch) to get a shareable link.

## Features

| Module | What it does |
|---|---|
| **Dashboard** | KPI cards (total observations, unsafe acts, unsafe conditions, near miss, LTI, fatal, **LTIFR**, **TRIR**, training compliance %, open/overdue actions, open escalations), monthly trend chart, incident-mix donut, KPI performance bars, "Attention Required" list and recent activity |
| **Observations** | Log **unsafe acts** and **unsafe conditions** with category, location, risk level, action owner, due date and status. Overdue items flag automatically |
| **Incidents** | Record **near miss, first aid, medical treatment, LTI, fatal, property damage and environmental** incidents with severity, investigation status and CAPA |
| **Training** | Employee training records with automatic **Valid / Expiring Soon (≤30 days) / Expired** status and compliance % |
| **KPI Tracker** | Monthly EHS KPIs with target vs actual, achievement % and traffic-light (RAG) status — supports "higher is better" and "lower is better" KPIs |
| **Actions / CAPA** | Corrective & preventive actions with source, owner, priority, progress % and overdue highlighting |
| **Escalations** | Escalate stuck issues at **L1 (Supervisor) / L2 (Department Head) / L3 (Plant/Project Head)** with owner and resolution due date |
| **Reports & Power BI** | One-click **CSV export** of every module, JSON backup/restore, and a printable management report |

Every module supports **add / edit / delete, live search and filters**. Data is stored in the browser's `localStorage`, so it persists between visits on the same device. Fictional sample data is included so you can explore immediately — reset it any time from *Reports & Power BI*.

## How to Use

1. **Log daily** — record unsafe acts/conditions, near misses and training the same day. Use **+ Quick Add** from anywhere.
2. **Track & close** — assign an owner and due date to every finding. Overdue items turn red and appear under "Attention Required".
3. **Review monthly** — update KPI targets vs actuals, escalate stuck issues, export CSVs to Power BI and print the report for management review.
4. **Set man-hours** — enter year-to-date man-hours in the top bar; LTIFR (per 1,000,000 hours) and TRIR (per 200,000 hours) recalculate instantly.

## Connect to Power BI

Each CSV export is Power BI-ready: one header row, ISO dates (`YYYY-MM-DD`), no merged cells.

1. Go to **Reports & Power BI** and export the CSVs you need (`ehs-observations.csv`, `ehs-incidents.csv`, `ehs-training.csv`, `ehs-kpi.csv`, `ehs-actions.csv`, `ehs-escalations.csv`). A ready-made `sample-data.csv` (observations format) is included in this repo to test with.
2. Open **Power BI Desktop → Get Data → Text/CSV**, select a file, and repeat for each table.
3. In Power Query, confirm date columns are type **Date** and numeric columns are **Decimal/Whole Number**, then **Close & Apply**.
4. Create a **Date table** (*Modeling → New Table*) and relate it to each table's date column for time-intelligence measures.
5. Example DAX measures:

   ```DAX
   LTIFR = DIVIDE(COUNTROWS(FILTER(Incidents, Incidents[type] = "LTI")) * 1000000, [ManHours])
   Open Actions = COUNTROWS(FILTER(Actions, Actions[status] <> "Closed"))
   Training Compliance % = DIVIDE(COUNTROWS(FILTER(Training, Training[status] = "Valid")), COUNTROWS(Training))
   ```

6. Build KPI cards, a monthly trend line, an incident-mix donut and an overdue-actions table. Publish to Power BI Service and schedule refresh from the OneDrive/SharePoint folder where you save fresh exports. **Keep file names unchanged** so refresh keeps working.

## Files

```
index.html       App layout (sidebar, dashboard, module views, reports)
styles.css       Professional white / navy / gold theme, responsive + print styles
app.js           All logic: data, CRUD, charts (canvas, no CDN), CSV export
sample-data.csv  Sample observations in the exact export format
README.md        This file
```

## Notes & Disclaimer

- Data lives only in your browser. Use **Download JSON Backup** regularly, especially before clearing browser data or switching devices.
- Sample records are fictional and for demonstration only.
- This tool supports competent-person review and record-keeping. It does not replace legal advice, statutory reporting, or site-specific risk assessment. Verify incident classification (e.g., LTI/fatal reporting) against your applicable legal requirements.

## Contact

**EHSPro Services** — ehspro.services1@gmail.com
EHS/ESG digital tools: Excel trackers, ISO audit templates, safety checklists and GHG calculators.
