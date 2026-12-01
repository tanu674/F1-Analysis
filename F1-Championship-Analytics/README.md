# Formula 1 Championship Analytics

An interactive **Formula 1 Championship Analytics** web application built with **Python, Streamlit, Pandas, NumPy, and Matplotlib** for historical motorsport data analysis and academic demonstration.

---

## Project Structure

```text
F1-Championship-Analytics/
│
├── app.py
├── requirements.txt
├── README.md
│
└── datasets/
    ├── drivers.csv
    ├── constructors.csv
    ├── circuits.csv
    ├── races.csv
    ├── results.csv
    └── qualifying.csv
```

---

## Features & Pages

1. **Dashboard Overview**: Total drivers, constructors, races, circuits, seasons, total championship points, recent season snapshot, Top 5 drivers & constructors by wins, and statistical insights.
2. **Driver Analysis**: Interactive driver dropdown, head-to-head comparison, Top 10 drivers by wins, average finishing position, nationality distribution pie chart, and yearly championship trends.
3. **Constructor Analysis**: Multi-constructor comparison, Top constructors by wins, rankings table, nationality points share, and multi-team season trend lines.
4. **Race Analysis**: Year & circuit filters, total races per season, races by country, most frequently used circuits, and filtered race winner logs.
5. **Championship Trends**: Multi-season driver and constructor championship trajectories, race points distribution histogram, and season-by-season leading performers.
6. **Data Explorer**: Inspect all six CSV datasets, view dimensions and missing-value statistics, search records, select columns, and download filtered CSVs.

---

## Installation & Setup Instructions

### 1. Prerequisites
- Python **3.11** or higher installed (`python --version`)
- `pip` package manager

### 2. Install Python Dependencies
Navigate into the `F1-Championship-Analytics` directory and run:

```bash
cd F1-Championship-Analytics
python -m venv venv
# Activate virtual environment:
# Windows: venv\Scripts\activate
# macOS / Linux: source venv/bin/activate

pip install -r requirements.txt
```

### 3. Run the Application Locally
Start the Streamlit server with:

```bash
streamlit run app.py
```

The application will open in your browser at `http://localhost:8501`.

---

## Loading Historical Formula 1 CSV Datasets

### Option A: Use Built-in Sample Demonstration Data
- In the left sidebar, check **"Use Sample Demonstration Data"** to explore all charts and pages immediately using simulated demonstration records.
- Alternatively, the `datasets/` folder includes starter demonstration CSV files so the app runs out of the box.

### Option B: Download Real Historical F1 CSV Datasets
You can obtain real Formula 1 historical datasets from:
- **Kaggle — Formula 1 World Championship (1950–2024)**: `https://www.kaggle.com/datasets/rohanrao/formula-1-world-championship-1950-2020`
- **Ergast / Jolpica F1 Database CSV Exports**: `https://github.com/jolpica/jolpica-f1`

Place `drivers.csv`, `constructors.csv`, `circuits.csv`, `races.csv`, `results.csv`, and `qualifying.csv` inside the `datasets/` folder or upload them directly using the sidebar CSV uploader.

### Expected CSV Columns
- `drivers.csv`: `driverId`, `forename`, `surname`, `nationality`, `dateOfBirth`
- `constructors.csv`: `constructorId`, `constructorName` (or `name`), `nationality`
- `circuits.csv`: `circuitId`, `circuitName` (or `name`), `location`, `country`
- `races.csv`: `raceId`, `year`, `round`, `raceName` (or `name`), `circuitId`
- `results.csv`: `resultId`, `raceId`, `driverId`, `constructorId`, `grid`, `position`, `points`
- `qualifying.csv`: `qualifyId`, `raceId`, `driverId`, `constructorId`, `position`
