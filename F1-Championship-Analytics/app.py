"""
Formula 1 Championship Analytics - Interactive Streamlit Application
--------------------------------------------------------------------
Tech Stack: Python 3.11+, Streamlit, Pandas, NumPy, Matplotlib, OS, CSV
Run locally: streamlit run app.py
"""

import os
import csv
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import streamlit as st

# ---------------------------------------------------------------------------
# Page Configuration & Dark Formula 1 Theme Styling
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="F1 Championship Analytics",
    page_icon="🏁",
    layout="wide",
    initial_sidebar_state="expanded",
)

CUSTOM_CSS = """
<style>
    .stApp {
        background-color: #0B0C0E;
        color: #F4F5F7;
    }
    section[data-testid="stSidebar"] {
        background-color: #101216;
        border-right: 1px solid rgba(255, 255, 255, 0.08);
    }
    .kpi-card {
        background-color: #14161B;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        padding: 16px 18px;
        margin-bottom: 12px;
    }
    .kpi-label {
        color: #94A3B8;
        font-size: 0.82rem;
        font-weight: 500;
        margin-bottom: 6px;
    }
    .kpi-value {
        color: #FFFFFF;
        font-size: 1.65rem;
        font-weight: 700;
        font-family: monospace;
    }
    .accent-red {
        color: #E10600;
    }
    .section-banner {
        background-color: #14161B;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 10px;
        padding: 16px 20px;
        margin-bottom: 16px;
    }
    div.stButton > button:first-child {
        background-color: #E10600;
        color: #FFFFFF;
        border: none;
        border-radius: 8px;
        font-weight: 600;
    }
    div.stButton > button:first-child:hover {
        background-color: #C70500;
        color: #FFFFFF;
    }
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)

# Configure Matplotlib dark charcoal styling
plt.rcParams.update(
    {
        "figure.facecolor": "#14161B",
        "axes.facecolor": "#14161B",
        "axes.edgecolor": "#2E333D",
        "axes.labelcolor": "#CBD5E1",
        "text.color": "#F4F5F7",
        "xtick.color": "#94A3B8",
        "ytick.color": "#94A3B8",
        "grid.color": "#262A33",
        "grid.linestyle": "--",
        "grid.alpha": 0.6,
        "legend.facecolor": "#101216",
        "legend.edgecolor": "#2E333D",
    }
)

F1_PALETTE = ["#E10600", "#38BDF8", "#F59E0B", "#10B981", "#A78BFA", "#F472B6", "#94A3B8"]

DATASETS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "datasets")

REQUIRED_SCHEMAS = {
    "drivers.csv": ["driverId", "forename", "surname", "nationality", "dateOfBirth"],
    "constructors.csv": ["constructorId", "constructorName", "nationality"],
    "circuits.csv": ["circuitId", "circuitName", "location", "country"],
    "races.csv": ["raceId", "year", "round", "raceName", "circuitId"],
    "results.csv": ["resultId", "raceId", "driverId", "constructorId", "grid", "position", "points"],
    "qualifying.csv": ["qualifyId", "raceId", "driverId", "constructorId", "position"],
}

COLUMN_ALIASES = {
    "constructors.csv": {"name": "constructorName"},
    "circuits.csv": {"name": "circuitName"},
    "races.csv": {"name": "raceName"},
    "drivers.csv": {"dob": "dateOfBirth"},
}


# ---------------------------------------------------------------------------
# Sample Demonstration Data Generator (Used if user enables Sample Mode)
# ---------------------------------------------------------------------------
def build_sample_dataframes() -> dict[str, pd.DataFrame]:
    """Generate deterministic demonstration F1-style DataFrames for testing."""
    drivers = pd.DataFrame(
        [
            (1, "Alex", "Mercer", "British", "1993-04-12"),
            (2, "Mateo", "Vargas", "Spanish", "1995-09-21"),
            (3, "Lukas", "Berger", "German", "1992-01-18"),
            (4, "Liam", "OConnor", "Australian", "1996-07-03"),
            (5, "Pierre", "Moreau", "French", "1994-11-29"),
            (6, "Kenji", "Takahashi", "Japanese", "1997-02-14"),
            (7, "Marco", "Bellini", "Italian", "1991-06-08"),
            (8, "Soren", "Lindqvist", "Finnish", "1994-03-25"),
            (9, "Noah", "Van Dijk", "Dutch", "1998-08-19"),
            (10, "Carlos", "Mendoza", "Mexican", "1992-12-04"),
            (11, "Oliver", "Bennett", "British", "1999-05-11"),
            (12, "Henrik", "Solberg", "Danish", "1995-10-30"),
        ],
        columns=REQUIRED_SCHEMAS["drivers.csv"],
    )

    constructors = pd.DataFrame(
        [
            (1, "Apex GP Racing", "British"),
            (2, "Scuderia Rossa", "Italian"),
            (3, "Silver Arrow Motorsport", "German"),
            (4, "Alpine Crest F1", "French"),
            (5, "Vortex Red Engineering", "Austrian"),
            (6, "Pacific Works Racing", "Japanese"),
        ],
        columns=REQUIRED_SCHEMAS["constructors.csv"],
    )

    circuits = pd.DataFrame(
        [
            (1, "Silverstone International", "Silverstone", "UK"),
            (2, "Autodromo Nazionale Monza", "Monza", "Italy"),
            (3, "Circuit de Monaco", "Monte-Carlo", "Monaco"),
            (4, "Suzuka Grand Prix Circuit", "Suzuka", "Japan"),
            (5, "Circuit de Spa-Francorchamps", "Spa", "Belgium"),
            (6, "Circuit of the Americas", "Austin", "USA"),
            (7, "Marina Bay Street Circuit", "Marina Bay", "Singapore"),
            (8, "Red Bull Ring", "Spielberg", "Austria"),
            (9, "Interlagos Autodromo", "Sao Paulo", "Brazil"),
            (10, "Albert Park Circuit", "Melbourne", "Australia"),
        ],
        columns=REQUIRED_SCHEMAS["circuits.csv"],
    )

    races_template = [
        ("Australian Grand Prix", 10),
        ("Monaco Grand Prix", 3),
        ("British Grand Prix", 1),
        ("Austrian Grand Prix", 8),
        ("Belgian Grand Prix", 5),
        ("Italian Grand Prix", 2),
        ("Singapore Grand Prix", 7),
        ("Japanese Grand Prix", 4),
        ("United States Grand Prix", 6),
        ("Brazilian Grand Prix", 9),
    ]

    points_table = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0]
    races_rows, results_rows, qual_rows = [], [], []
    race_id, result_id, qual_id = 1, 1, 1

    def get_constructor(d_id: int, yr: int) -> int:
        if yr >= 2021 and d_id == 9:
            return 5
        if yr >= 2022 and d_id == 11:
            return 1
        return ((d_id - 1) % 6) + 1

    for yr in range(2015, 2025):
        n_rounds = 10 if yr >= 2021 else (8 if yr >= 2018 else 6)
        for rnd in range(1, n_rounds + 1):
            r_name, c_id = races_template[(rnd - 1) % len(races_template)]
            races_rows.append((race_id, yr, rnd, r_name, c_id))

            rng = np.random.default_rng(seed=yr * 100 + rnd)
            qual_scores = []
            for d_id in range(1, 13):
                team_id = get_constructor(d_id, yr)
                base = 0.5
                if yr <= 2018 and team_id == 3:
                    base += 0.35
                if 2019 <= yr <= 2021 and team_id == 2:
                    base += 0.32
                if yr >= 2022 and team_id in (5, 1):
                    base += 0.38
                if d_id in (1, 9):
                    base += 0.14
                qual_scores.append((d_id, team_id, base + rng.uniform(0, 0.45)))

            qual_scores.sort(key=lambda x: x[2], reverse=True)
            race_entries = []
            for idx, (d_id, team_id, _) in enumerate(qual_scores):
                q_pos = idx + 1
                qual_rows.append((qual_id, race_id, d_id, team_id, q_pos))
                qual_id += 1
                noise = rng.uniform(0, 1)
                dnf = noise < 0.055
                pace = (13 - q_pos) * 0.65 + noise * 4.2
                race_entries.append((d_id, team_id, q_pos, pace, dnf))

            race_entries.sort(key=lambda x: (x[4], -x[3]))
            for idx, (d_id, team_id, q_pos, _, dnf) in enumerate(race_entries):
                pos_val = np.nan if dnf else (idx + 1)
                pts_val = 0.0 if dnf else float(points_table[idx])
                grid_val = np.nan if (d_id == 12 and rnd == 1 and yr == 2016) else q_pos
                results_rows.append((result_id, race_id, d_id, team_id, grid_val, pos_val, pts_val))
                result_id += 1

            race_id += 1

    races = pd.DataFrame(races_rows, columns=REQUIRED_SCHEMAS["races.csv"])
    results = pd.DataFrame(results_rows, columns=REQUIRED_SCHEMAS["results.csv"])
    qualifying = pd.DataFrame(qual_rows, columns=REQUIRED_SCHEMAS["qualifying.csv"])

    return {
        "drivers.csv": drivers,
        "constructors.csv": constructors,
        "circuits.csv": circuits,
        "races.csv": races,
        "results.csv": results,
        "qualifying.csv": qualifying,
    }


# ---------------------------------------------------------------------------
# CSV Loading, Validation, Cleaning & Relational Merging
# ---------------------------------------------------------------------------
def standardize_columns(df: pd.DataFrame, filename: str) -> pd.DataFrame:
    aliases = COLUMN_ALIASES.get(filename, {})
    rename_map = {col: aliases[col] for col in df.columns if col in aliases and aliases[col] not in df.columns}
    if rename_map:
        df = df.rename(columns=rename_map)
    return df


def validate_dataframes(raw_dfs: dict[str, pd.DataFrame]) -> tuple[bool, list[str]]:
    errors: list[str] = []
    for fname, req_cols in REQUIRED_SCHEMAS.items():
        if fname not in raw_dfs:
            errors.append(f"Missing required CSV file: `{fname}`")
            continue
        df = raw_dfs[fname]
        if df.empty:
            errors.append(f"`{fname}` is empty (0 rows).")
            continue
        missing_cols = [c for c in req_cols if c not in df.columns]
        if missing_cols:
            errors.append(f"`{fname}` is missing columns: {', '.join(missing_cols)}")
    return len(errors) == 0, errors


def clean_and_merge_datasets(raw_dfs: dict[str, pd.DataFrame]) -> dict[str, pd.DataFrame]:
    r"""Clean missing values (\N, NaN) and merge all 6 datasets via relational IDs."""
    drivers = raw_dfs["drivers.csv"].copy()
    constructors = raw_dfs["constructors.csv"].copy()
    circuits = raw_dfs["circuits.csv"].copy()
    races = raw_dfs["races.csv"].copy()
    results = raw_dfs["results.csv"].copy()
    qualifying = raw_dfs["qualifying.csv"].copy()

    # Clean text missing values
    drivers["forename"] = drivers["forename"].fillna("").astype(str).str.strip()
    drivers["surname"] = drivers["surname"].fillna("").astype(str).str.strip()
    drivers["driverName"] = (drivers["forename"] + " " + drivers["surname"]).str.strip()
    drivers["nationality"] = drivers["nationality"].fillna("Unknown").replace("\\N", "Unknown")
    drivers["dateOfBirth"] = drivers["dateOfBirth"].fillna("Unknown").replace("\\N", "Unknown")

    constructors["constructorName"] = constructors["constructorName"].fillna("Unknown")
    constructors["nationality"] = constructors["nationality"].fillna("Unknown").replace("\\N", "Unknown")

    circuits["circuitName"] = circuits["circuitName"].fillna("Unknown")
    circuits["location"] = circuits["location"].fillna("Unknown").replace("\\N", "Unknown")
    circuits["country"] = circuits["country"].fillna("Unknown").replace("\\N", "Unknown")

    # Numeric conversions
    for col in ["year", "round", "raceId", "circuitId"]:
        races[col] = pd.to_numeric(races[col], errors="coerce")
    races = races.dropna(subset=["raceId", "year"]).copy()
    races["year"] = races["year"].astype(int)
    races["round"] = races["round"].fillna(1).astype(int)

    for col in ["resultId", "raceId", "driverId", "constructorId", "grid", "position", "points"]:
        results[col] = pd.to_numeric(results[col], errors="coerce")
    results = results.dropna(subset=["resultId", "raceId", "driverId", "constructorId"]).copy()
    results["points"] = results["points"].fillna(0.0)

    for col in ["qualifyId", "raceId", "driverId", "constructorId", "position"]:
        qualifying[col] = pd.to_numeric(qualifying[col], errors="coerce")
    qualifying = qualifying.dropna(subset=["qualifyId", "raceId", "driverId", "constructorId"]).copy()

    # Relational ID Merges
    race_circuit = races.merge(
        circuits[["circuitId", "circuitName", "location", "country"]],
        on="circuitId",
        how="left",
    )
    qual_lookup = qualifying[["raceId", "driverId", "position"]].rename(columns={"position": "qualifyingPosition"})

    merged = (
        results.merge(race_circuit, on="raceId", how="inner")
        .merge(drivers[["driverId", "driverName", "nationality", "dateOfBirth"]], on="driverId", how="inner")
        .merge(
            constructors[["constructorId", "constructorName", "nationality"]].rename(
                columns={"nationality": "constructorNationality"}
            ),
            on="constructorId",
            how="inner",
        )
        .merge(qual_lookup, on=["raceId", "driverId"], how="left")
    )

    return {
        "drivers": drivers,
        "constructors": constructors,
        "circuits": circuits,
        "races": races,
        "results": results,
        "qualifying": qualifying,
        "merged": merged,
    }


def load_from_local_folder() -> dict[str, pd.DataFrame]:
    loaded: dict[str, pd.DataFrame] = {}
    if not os.path.isdir(DATASETS_DIR):
        return loaded
    for fname in REQUIRED_SCHEMAS:
        fpath = os.path.join(DATASETS_DIR, fname)
        if os.path.isfile(fpath):
            df = pd.read_csv(fpath, na_values=["\\N", "NA", "N/A", "null", "None"])
            loaded[fname] = standardize_columns(df, fname)
    return loaded


def render_kpi_card(label: str, value: str, accent: bool = False) -> None:
    cls = "kpi-value accent-red" if accent else "kpi-value"
    st.markdown(
        f'<div class="kpi-card"><div class="kpi-label">{label}</div><div class="{cls}">{value}</div></div>',
        unsafe_allow_html=True,
    )


# ---------------------------------------------------------------------------
# Sidebar Navigation & Dataset Controls
# ---------------------------------------------------------------------------
with st.sidebar:
    st.markdown("## 🏁 F1 CHAMPIONSHIP ANALYTICS")
    st.caption("Historical Telemetry & Championship Insights")
    st.divider()

    page = st.radio(
        "Navigation",
        [
            "Dashboard Overview",
            "Driver Analysis",
            "Constructor Analysis",
            "Race Analysis",
            "Championship Trends",
            "Data Explorer",
        ],
    )

    st.divider()
    st.subheader("Dataset Source")
    uploaded_files = st.file_uploader(
        "Upload F1 CSV files (6 required)",
        type=["csv"],
        accept_multiple_files=True,
        help="Upload drivers.csv, constructors.csv, circuits.csv, races.csv, results.csv, qualifying.csv",
    )

    use_sample = st.checkbox(
        "Use Sample Demonstration Data",
        value=False,
        help="Load built-in demonstration data for testing when real F1 CSV files are not uploaded.",
    )

# Resolve active datasets
raw_datasets: dict[str, pd.DataFrame] = {}
data_source_label = ""

if use_sample:
    raw_datasets = build_sample_dataframes()
    data_source_label = "Sample Demonstration Data (Simulated F1-style records for testing)"
elif uploaded_files:
    for up_file in uploaded_files:
        fname = os.path.basename(up_file.name)
        if fname in REQUIRED_SCHEMAS:
            df = pd.read_csv(up_file, na_values=["\\N", "NA", "N/A", "null", "None"])
            raw_datasets[fname] = standardize_columns(df, fname)
    data_source_label = "User Uploaded CSV Datasets"
else:
    raw_datasets = load_from_local_folder()
    if raw_datasets:
        data_source_label = "Local `datasets/` Folder CSVs"

is_valid, validation_errors = validate_dataframes(raw_datasets)

if not is_valid:
    st.title("F1 CHAMPIONSHIP ANALYTICS")
    st.warning("Required Formula 1 CSV datasets are missing or incomplete.")
    st.markdown(
        """
        ### Required CSV Files (`datasets/` or Sidebar Upload)
        Please upload all **six** required CSV files or enable **Use Sample Demonstration Data** in the sidebar:
        1. `drivers.csv` (`driverId, forename, surname, nationality, dateOfBirth`)
        2. `constructors.csv` (`constructorId, constructorName, nationality`)
        3. `circuits.csv` (`circuitId, circuitName, location, country`)
        4. `races.csv` (`raceId, year, round, raceName, circuitId`)
        5. `results.csv` (`resultId, raceId, driverId, constructorId, grid, position, points`)
        6. `qualifying.csv` (`qualifyId, raceId, driverId, constructorId, position`)
        """
    )
    for err in validation_errors:
        st.error(err)
    st.stop()

data = clean_and_merge_datasets(raw_datasets)
drivers_df = data["drivers"]
constructors_df = data["constructors"]
circuits_df = data["circuits"]
races_df = data["races"]
results_df = data["results"]
qualifying_df = data["qualifying"]
merged_df = data["merged"]

if use_sample:
    st.info(f"Active Source: **{data_source_label}** — Enable real CSV upload in the sidebar to analyze official historical records.")
else:
    st.caption(f"Active Source: {data_source_label} · {len(merged_df):,} merged race entries")

# ---------------------------------------------------------------------------
# PAGE 1: Dashboard Overview
# ---------------------------------------------------------------------------
if page == "Dashboard Overview":
    st.title("Championship Overview")
    seasons = sorted(races_df["year"].unique())
    total_points = float(merged_df["points"].sum())

    c1, c2, c3, c4, c5, c6 = st.columns(6)
    with c1:
        render_kpi_card("Total Drivers", f"{len(drivers_df):,}")
    with c2:
        render_kpi_card("Total Constructors", f"{len(constructors_df):,}")
    with c3:
        render_kpi_card("Total Races", f"{len(races_df):,}")
    with c4:
        render_kpi_card("Total Circuits", f"{len(circuits_df):,}")
    with c5:
        render_kpi_card("Total Seasons", f"{len(seasons):,}")
    with c6:
        render_kpi_card("Recorded Points", f"{total_points:,.1f}", accent=True)

    col_left, col_right = st.columns([5, 7])
    with col_left:
        latest_year = int(max(seasons)) if seasons else 0
        latest_df = merged_df[merged_df["year"] == latest_year]
        latest_races = races_df[races_df["year"] == latest_year]
        top_drv = latest_df.groupby("driverName")["points"].sum().sort_values(ascending=False)
        top_con = latest_df.groupby("constructorName")["points"].sum().sort_values(ascending=False)

        st.subheader(f"Recent Season Snapshot ({latest_year})")
        st.write(f"- **Races Held:** {len(latest_races)}")
        st.write(f"- **Season Points Awarded:** {latest_df['points'].sum():,.1f}")
        if not top_drv.empty:
            st.write(f"- **Leading Driver:** {top_drv.index[0]} ({top_drv.iloc[0]:,.1f} pts)")
        if not top_con.empty:
            st.write(f"- **Leading Constructor:** {top_con.index[0]} ({top_con.iloc[0]:,.1f} pts)")

    with col_right:
        st.subheader("Statistical Insights")
        pole_df = merged_df[(merged_df["qualifyingPosition"] == 1) | (merged_df["grid"] == 1)]
        if not pole_df.empty:
            pole_wins = int((pole_df["position"] == 1).sum())
            st.write(f"- **Pole-to-Win Conversion:** {pole_wins / len(pole_df) * 100:.1f}% ({pole_wins}/{len(pole_df)} poles)")
        busiest = races_df.groupby("year").size().sort_values(ascending=False)
        if not busiest.empty:
            st.write(f"- **Longest Calendar:** {busiest.iloc[0]} races in {busiest.index[0]}")
        podiums_by_con = merged_df[merged_df["position"] <= 3].groupby("constructorName").size().sort_values(ascending=False)
        if not podiums_by_con.empty:
            st.write(f"- **Most Constructor Podiums:** {podiums_by_con.index[0]} ({podiums_by_con.iloc[0]} podiums)")

    st.divider()
    ch1, ch2 = st.columns(2)
    wins_df = merged_df[merged_df["position"] == 1]

    with ch1:
        top5_drv = wins_df.groupby("driverName").size().sort_values(ascending=False).head(5)
        fig, ax = plt.subplots(figsize=(7, 4.2))
        if not top5_drv.empty:
            ax.bar(top5_drv.index, top5_drv.values, color="#E10600")
            ax.set_title("Top 5 Drivers by Race Wins", fontsize=12, fontweight="bold")
            ax.set_xlabel("Driver")
            ax.set_ylabel("Race Wins")
            ax.grid(axis="y")
            plt.xticks(rotation=20, ha="right")
        plt.tight_layout()
        st.pyplot(fig)

    with ch2:
        top5_con = wins_df.groupby("constructorName").size().sort_values(ascending=False).head(5)
        fig, ax = plt.subplots(figsize=(7, 4.2))
        if not top5_con.empty:
            ax.bar(top5_con.index, top5_con.values, color="#E10600")
            ax.set_title("Top 5 Constructors by Race Wins", fontsize=12, fontweight="bold")
            ax.set_xlabel("Constructor")
            ax.set_ylabel("Race Wins")
            ax.grid(axis="y")
            plt.xticks(rotation=20, ha="right")
        plt.tight_layout()
        st.pyplot(fig)

# ---------------------------------------------------------------------------
# PAGE 2: Driver Analysis
# ---------------------------------------------------------------------------
elif page == "Driver Analysis":
    st.title("Driver Performance Analysis")
    driver_names = sorted(drivers_df["driverName"].unique())
    c_sel1, c_sel2 = st.columns(2)
    with c_sel1:
        selected_driver = st.selectbox("Select Primary Driver", driver_names, index=0)
    with c_sel2:
        compare_driver = st.selectbox("Compare With Driver", driver_names, index=min(1, len(driver_names) - 1))

    d_rows = merged_df[merged_df["driverName"] == selected_driver]
    c_rows = merged_df[merged_df["driverName"] == compare_driver]

    m1, m2, m3, m4 = st.columns(4)
    with m1:
        render_kpi_card("Race Participations", f"{len(d_rows)}")
    with m2:
        render_kpi_card("Championship Points", f"{d_rows['points'].sum():,.1f}", accent=True)
    with m3:
        avg_pos = d_rows["position"].mean()
        render_kpi_card("Avg Finishing Position", f"P{avg_pos:.2f}" if pd.notna(avg_pos) else "N/A")
    with m4:
        render_kpi_card("Grand Prix Wins", f"{int((d_rows['position'] == 1).sum())}")

    col_a, col_b = st.columns([7, 5])
    with col_a:
        top10_drv = (
            merged_df[merged_df["position"] == 1]
            .groupby("driverName")
            .size()
            .sort_values(ascending=True)
            .tail(10)
        )
        fig, ax = plt.subplots(figsize=(7.5, 4.6))
        if not top10_drv.empty:
            ax.barh(top10_drv.index, top10_drv.values, color="#E10600")
            ax.set_title("Top 10 Drivers by Race Wins", fontsize=12, fontweight="bold")
            ax.set_xlabel("Total Wins")
            ax.set_ylabel("Driver")
            ax.grid(axis="x")
        plt.tight_layout()
        st.pyplot(fig)

    with col_b:
        nat_counts = drivers_df["nationality"].value_counts()
        top_nats = nat_counts.head(6)
        if len(nat_counts) > 6:
            top_nats["Other"] = nat_counts.iloc[6:].sum()
        fig, ax = plt.subplots(figsize=(6, 4.6))
        ax.pie(
            top_nats.values,
            labels=top_nats.index,
            autopct="%1.1f%%",
            colors=F1_PALETTE[: len(top_nats)],
            startangle=140,
        )
        ax.set_title("Driver Nationality Distribution", fontsize=12, fontweight="bold")
        plt.tight_layout()
        st.pyplot(fig)

    # Driver Yearly Trend + Comparison
    col_c, col_d = st.columns([7, 5])
    with col_c:
        fig, ax = plt.subplots(figsize=(7.5, 4.2))
        t1 = d_rows.groupby("year")["points"].sum()
        ax.plot(t1.index, t1.values, marker="o", color="#E10600", linewidth=2.2, label=selected_driver)
        if compare_driver != selected_driver:
            t2 = c_rows.groupby("year")["points"].sum()
            ax.plot(t2.index, t2.values, marker="s", color="#38BDF8", linewidth=2.0, label=compare_driver)
        ax.set_title("Driver Championship Points by Year", fontsize=12, fontweight="bold")
        ax.set_xlabel("Season Year")
        ax.set_ylabel("Points Scored")
        ax.legend()
        ax.grid(True)
        plt.tight_layout()
        st.pyplot(fig)

    with col_d:
        st.subheader("Driver Performance Comparison")
        comp_df = pd.DataFrame(
            {
                "Metric": ["Participations", "Wins", "Podiums", "Total Points", "Avg Finish"],
                selected_driver: [
                    len(d_rows),
                    int((d_rows["position"] == 1).sum()),
                    int((d_rows["position"] <= 3).sum()),
                    round(float(d_rows["points"].sum()), 1),
                    round(float(d_rows["position"].mean()), 2) if d_rows["position"].notna().any() else None,
                ],
                compare_driver: [
                    len(c_rows),
                    int((c_rows["position"] == 1).sum()),
                    int((c_rows["position"] <= 3).sum()),
                    round(float(c_rows["points"].sum()), 1),
                    round(float(c_rows["position"].mean()), 2) if c_rows["position"].notna().any() else None,
                ],
            }
        )
        st.dataframe(comp_df, use_container_width=True, hide_index=True)

# ---------------------------------------------------------------------------
# PAGE 3: Constructor Analysis
# ---------------------------------------------------------------------------
elif page == "Constructor Analysis":
    st.title("Constructor Performance Analysis")
    all_teams = sorted(constructors_df["constructorName"].unique())
    selected_teams = st.multiselect(
        "Select Constructors to Compare",
        all_teams,
        default=all_teams[: min(3, len(all_teams))],
    )
    if not selected_teams:
        selected_teams = all_teams[:1]

    c1, c2 = st.columns(2)
    with c1:
        top_con_wins = (
            merged_df[merged_df["position"] == 1]
            .groupby("constructorName")
            .size()
            .sort_values(ascending=True)
            .tail(10)
        )
        fig, ax = plt.subplots(figsize=(7, 4.4))
        if not top_con_wins.empty:
            ax.barh(top_con_wins.index, top_con_wins.values, color="#E10600")
            ax.set_title("Top Constructors by Race Wins", fontsize=12, fontweight="bold")
            ax.set_xlabel("Race Wins")
            ax.set_ylabel("Constructor")
            ax.grid(axis="x")
        plt.tight_layout()
        st.pyplot(fig)

    with c2:
        sel_df = merged_df[merged_df["constructorName"].isin(selected_teams)]
        pts_compare = sel_df.groupby("constructorName")["points"].sum().sort_values(ascending=False)
        fig, ax = plt.subplots(figsize=(7, 4.4))
        if not pts_compare.empty:
            ax.bar(pts_compare.index, pts_compare.values, color=F1_PALETTE[: len(pts_compare)])
            ax.set_title("Selected Constructors — Total Points Comparison", fontsize=12, fontweight="bold")
            ax.set_xlabel("Constructor")
            ax.set_ylabel("Total Points")
            ax.grid(axis="y")
            plt.xticks(rotation=18, ha="right")
        plt.tight_layout()
        st.pyplot(fig)

    c3, c4 = st.columns([7, 5])
    with c3:
        fig, ax = plt.subplots(figsize=(7.5, 4.2))
        for idx, team in enumerate(selected_teams):
            t_df = merged_df[merged_df["constructorName"] == team].groupby("year")["points"].sum()
            ax.plot(t_df.index, t_df.values, marker="o", linewidth=2, color=F1_PALETTE[idx % len(F1_PALETTE)], label=team)
        ax.set_title("Constructor Championship Trends", fontsize=12, fontweight="bold")
        ax.set_xlabel("Season Year")
        ax.set_ylabel("Season Points")
        ax.legend()
        ax.grid(True)
        plt.tight_layout()
        st.pyplot(fig)

    with c4:
        nat_pts = merged_df.groupby("constructorNationality")["points"].sum().sort_values(ascending=False)
        fig, ax = plt.subplots(figsize=(6, 4.2))
        if not nat_pts.empty:
            ax.pie(nat_pts.values, labels=nat_pts.index, autopct="%1.1f%%", colors=F1_PALETTE[: len(nat_pts)])
            ax.set_title("Points Share by Constructor Nationality", fontsize=12, fontweight="bold")
        plt.tight_layout()
        st.pyplot(fig)

    st.subheader("Constructor Rankings & Team Statistics")
    rankings = (
        merged_df.groupby(["constructorName", "constructorNationality"])
        .agg(
            Entries=("resultId", "count"),
            Wins=("position", lambda s: int((s == 1).sum())),
            Podiums=("position", lambda s: int((s <= 3).sum())),
            Avg_Finish=("position", "mean"),
            Total_Points=("points", "sum"),
        )
        .reset_index()
        .sort_values(by=["Total_Points", "Wins"], ascending=False)
    )
    rankings["Avg_Finish"] = rankings["Avg_Finish"].round(2)
    st.dataframe(rankings, use_container_width=True, hide_index=True)

# ---------------------------------------------------------------------------
# PAGE 4: Race Analysis
# ---------------------------------------------------------------------------
elif page == "Race Analysis":
    st.title("Race & Circuit Analysis")
    years_list = ["All Seasons"] + [str(y) for y in sorted(races_df["year"].unique(), reverse=True)]
    circuits_list = ["All Circuits"] + sorted(circuits_df["circuitName"].unique())

    f1, f2 = st.columns(2)
    with f1:
        yr_filter = st.selectbox("Filter by Season", years_list)
    with f2:
        cir_filter = st.selectbox("Filter by Circuit", circuits_list)

    race_cir = races_df.merge(circuits_df, on="circuitId", how="left")
    filtered_races = race_cir.copy()
    if yr_filter != "All Seasons":
        filtered_races = filtered_races[filtered_races["year"] == int(yr_filter)]
    if cir_filter != "All Circuits":
        filtered_races = filtered_races[filtered_races["circuitName"] == cir_filter]

    col1, col2 = st.columns(2)
    with col1:
        per_season = race_cir if cir_filter == "All Circuits" else race_cir[race_cir["circuitName"] == cir_filter]
        season_counts = per_season.groupby("year").size()
        fig, ax = plt.subplots(figsize=(7, 4.2))
        ax.plot(season_counts.index, season_counts.values, marker="o", color="#E10600", linewidth=2.2, label="Races")
        ax.set_title("Total Races per Season", fontsize=12, fontweight="bold")
        ax.set_xlabel("Season Year")
        ax.set_ylabel("Number of Races")
        ax.legend()
        ax.grid(True)
        plt.tight_layout()
        st.pyplot(fig)

    with col2:
        by_country = filtered_races["country"].value_counts().head(10).sort_values(ascending=True)
        fig, ax = plt.subplots(figsize=(7, 4.2))
        if not by_country.empty:
            ax.barh(by_country.index, by_country.values, color="#E10600")
            ax.set_title("Number of Races by Country", fontsize=12, fontweight="bold")
            ax.set_xlabel("Races Held")
            ax.set_ylabel("Country")
            ax.grid(axis="x")
        plt.tight_layout()
        st.pyplot(fig)

    col3, col4 = st.columns(2)
    with col3:
        freq_circuits = filtered_races["circuitName"].value_counts().head(10).sort_values(ascending=True)
        fig, ax = plt.subplots(figsize=(7, 4.4))
        if not freq_circuits.empty:
            ax.barh(freq_circuits.index, freq_circuits.values, color="#38BDF8")
            ax.set_title("Most Frequently Used Circuits", fontsize=12, fontweight="bold")
            ax.set_xlabel("Grands Prix Hosted")
            ax.set_ylabel("Circuit")
            ax.grid(axis="x")
        plt.tight_layout()
        st.pyplot(fig)

    with col4:
        st.subheader("Filtered Historical Race Winners")
        winners = merged_df[merged_df["position"] == 1][["raceId", "driverName", "constructorName", "grid"]]
        race_summary = filtered_races.merge(winners, on="raceId", how="left").sort_values(
            by=["year", "round"], ascending=[False, True]
        )
        st.dataframe(
            race_summary[["year", "round", "raceName", "circuitName", "country", "driverName", "constructorName"]],
            use_container_width=True,
            hide_index=True,
        )

# ---------------------------------------------------------------------------
# PAGE 5: Championship Trends
# ---------------------------------------------------------------------------
elif page == "Championship Trends":
    st.title("Championship Trends")
    top5_d = merged_df.groupby("driverName")["points"].sum().sort_values(ascending=False).head(5).index.tolist()
    top5_c = merged_df.groupby("constructorName")["points"].sum().sort_values(ascending=False).head(5).index.tolist()

    col1, col2 = st.columns(2)
    with col1:
        fig, ax = plt.subplots(figsize=(7.5, 4.4))
        for idx, drv in enumerate(top5_d):
            s = merged_df[merged_df["driverName"] == drv].groupby("year")["points"].sum()
            ax.plot(s.index, s.values, marker="o", linewidth=2, color=F1_PALETTE[idx % len(F1_PALETTE)], label=drv)
        ax.set_title("Top 5 Drivers — Points Across Seasons", fontsize=12, fontweight="bold")
        ax.set_xlabel("Season Year")
        ax.set_ylabel("Season Points")
        ax.legend()
        ax.grid(True)
        plt.tight_layout()
        st.pyplot(fig)

    with col2:
        fig, ax = plt.subplots(figsize=(7.5, 4.4))
        for idx, con in enumerate(top5_c):
            s = merged_df[merged_df["constructorName"] == con].groupby("year")["points"].sum()
            ax.plot(s.index, s.values, marker="s", linewidth=2, color=F1_PALETTE[idx % len(F1_PALETTE)], label=con)
        ax.set_title("Top 5 Constructors — Points Across Seasons", fontsize=12, fontweight="bold")
        ax.set_xlabel("Season Year")
        ax.set_ylabel("Season Points")
        ax.legend()
        ax.grid(True)
        plt.tight_layout()
        st.pyplot(fig)

    col3, col4 = st.columns([5, 7])
    with col3:
        fig, ax = plt.subplots(figsize=(6.5, 4.2))
        ax.hist(merged_df["points"].dropna(), bins=10, color="#E10600", edgecolor="#0B0C0E")
        ax.set_title("Race Points Distribution Histogram", fontsize=12, fontweight="bold")
        ax.set_xlabel("Points Scored in a Race")
        ax.set_ylabel("Frequency (Race Entries)")
        ax.grid(axis="y")
        plt.tight_layout()
        st.pyplot(fig)

    with col4:
        st.subheader("Season-by-Season Leading Performers")
        season_rows = []
        for yr in sorted(races_df["year"].unique(), reverse=True):
            sub = merged_df[merged_df["year"] == yr]
            d_pts = sub.groupby("driverName")["points"].sum().sort_values(ascending=False)
            c_pts = sub.groupby("constructorName")["points"].sum().sort_values(ascending=False)
            season_rows.append(
                {
                    "Year": yr,
                    "Leading Driver": d_pts.index[0] if not d_pts.empty else "—",
                    "Driver Pts": round(float(d_pts.iloc[0]), 1) if not d_pts.empty else 0,
                    "Leading Constructor": c_pts.index[0] if not c_pts.empty else "—",
                    "Constructor Pts": round(float(c_pts.iloc[0]), 1) if not c_pts.empty else 0,
                }
            )
        st.dataframe(pd.DataFrame(season_rows), use_container_width=True, hide_index=True)

# ---------------------------------------------------------------------------
# PAGE 6: Data Explorer
# ---------------------------------------------------------------------------
elif page == "Data Explorer":
    st.title("CSV Data Explorer")
    dataset_choice = st.selectbox("Select Dataset", list(REQUIRED_SCHEMAS.keys()))
    df_view = raw_datasets[dataset_choice].copy()

    c1, c2, c3 = st.columns(3)
    with c1:
        render_kpi_card("Rows", f"{df_view.shape[0]:,}")
    with c2:
        render_kpi_card("Columns", f"{df_view.shape[1]}")
    with c3:
        render_kpi_card("Missing Cells", f"{int(df_view.isna().sum().sum()):,}", accent=True)

    with st.expander("Missing-Value Statistics by Column", expanded=True):
        mv_df = pd.DataFrame(
            {
                "Column": df_view.columns,
                "Missing Count": df_view.isna().sum().values,
                "Missing %": (df_view.isna().mean().values * 100).round(2),
                "Data Type": df_view.dtypes.astype(str).values,
            }
        )
        st.dataframe(mv_df, use_container_width=True, hide_index=True)

    f_col1, f_col2 = st.columns([5, 7])
    with f_col1:
        search_text = st.text_input("Search records (case-insensitive)")
    with f_col2:
        selected_cols = st.multiselect("Select Columns to Display", list(df_view.columns), default=list(df_view.columns))

    if search_text.strip():
        mask = df_view.astype(str).apply(lambda col: col.str.contains(search_text.strip(), case=False, na=False)).any(axis=1)
        df_view = df_view[mask]

    if selected_cols:
        df_view = df_view[selected_cols]

    st.dataframe(df_view, use_container_width=True, hide_index=True)

    csv_bytes = df_view.to_csv(index=False, quoting=csv.QUOTE_MINIMAL).encode("utf-8")
    st.download_button(
        label=f"Download Filtered {dataset_choice}",
        data=csv_bytes,
        file_name=f"filtered_{dataset_choice}",
        mime="text/csv",
    )
