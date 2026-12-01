"""
Formula 1 Championship Analytics
A simple, beginner-friendly Streamlit web app using Pandas, NumPy, and Matplotlib.
Run locally: streamlit run app.py
"""

import os
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import streamlit as st

# ---------------------------------------------------------------------------
# 1. Page Setup & Dark Formula 1 Theme (Black, Red, White)
# ---------------------------------------------------------------------------
st.set_page_config(page_title="Formula 1 Championship Analytics", page_icon="🏁", layout="wide")

st.markdown(
    """
    <style>
        .stApp {
            background-color: #0B0B0D;
            color: #FFFFFF;
        }
        section[data-testid="stSidebar"] {
            background-color: #141418;
            border-right: 1px solid #26262E;
        }
        .metric-box {
            background-color: #16161B;
            border: 1px solid #2A2A32;
            border-radius: 8px;
            padding: 16px;
            text-align: center;
        }
        .metric-title {
            color: #B3B3BD;
            font-size: 14px;
            margin-bottom: 6px;
        }
        .metric-value {
            color: #FFFFFF;
            font-size: 28px;
            font-weight: 700;
        }
        .metric-red {
            color: #E10600;
        }
    </style>
    """,
    unsafe_allow_html=True,
)

# Set Matplotlib colors to match the dark black/red/white F1 theme
plt.rcParams.update(
    {
        "figure.facecolor": "#16161B",
        "axes.facecolor": "#16161B",
        "axes.edgecolor": "#3A3A44",
        "axes.labelcolor": "#FFFFFF",
        "text.color": "#FFFFFF",
        "xtick.color": "#D1D1DA",
        "ytick.color": "#D1D1DA",
        "grid.color": "#2A2A32",
        "grid.linestyle": "--",
    }
)

REQUIRED_FILES = [
    "drivers.csv",
    "constructors.csv",
    "circuits.csv",
    "races.csv",
    "results.csv",
    "qualifying.csv",
]

DATASETS_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "datasets")


# ---------------------------------------------------------------------------
# 2. Simple Helper Functions for Loading & Cleaning CSV Data
# ---------------------------------------------------------------------------
def load_csv_files(uploaded_files):
    """Load the 6 CSV files from sidebar upload or local datasets/ folder."""
    dataframes = {}

    if uploaded_files:
        for file in uploaded_files:
            filename = os.path.basename(file.name)
            if filename in REQUIRED_FILES:
                dataframes[filename] = pd.read_csv(file, na_values=["\\N", "NA", "null", ""])
    elif os.path.isdir(DATASETS_FOLDER):
        for filename in REQUIRED_FILES:
            filepath = os.path.join(DATASETS_FOLDER, filename)
            if os.path.isfile(filepath):
                dataframes[filename] = pd.read_csv(filepath, na_values=["\\N", "NA", "null", ""])

    return dataframes


def standardize_column_names(dataframes):
    """Support both standard and Ergast CSV column names (e.g., name -> constructorName)."""
    if "name" in dataframes["constructors.csv"].columns and "constructorName" not in dataframes["constructors.csv"].columns:
        dataframes["constructors.csv"] = dataframes["constructors.csv"].rename(columns={"name": "constructorName"})

    if "name" in dataframes["circuits.csv"].columns and "circuitName" not in dataframes["circuits.csv"].columns:
        dataframes["circuits.csv"] = dataframes["circuits.csv"].rename(columns={"name": "circuitName"})

    if "name" in dataframes["races.csv"].columns and "raceName" not in dataframes["races.csv"].columns:
        dataframes["races.csv"] = dataframes["races.csv"].rename(columns={"name": "raceName"})

    return dataframes


def clean_and_merge_data(dataframes):
    """Clean missing values and merge the 6 tables using their IDs."""
    drivers = dataframes["drivers.csv"].copy()
    constructors = dataframes["constructors.csv"].copy()
    circuits = dataframes["circuits.csv"].copy()
    races = dataframes["races.csv"].copy()
    results = dataframes["results.csv"].copy()
    qualifying = dataframes["qualifying.csv"].copy()

    # Create full driver name and handle missing text values
    drivers["forename"] = drivers["forename"].fillna("").astype(str)
    drivers["surname"] = drivers["surname"].fillna("").astype(str)
    drivers["driverName"] = (drivers["forename"] + " " + drivers["surname"]).str.strip()
    drivers["nationality"] = drivers["nationality"].fillna("Unknown")

    constructors["constructorName"] = constructors["constructorName"].fillna("Unknown")
    circuits["circuitName"] = circuits["circuitName"].fillna("Unknown")
    circuits["country"] = circuits["country"].fillna("Unknown")

    # Convert numeric columns safely (invalid or missing values become NaN)
    for col in ["grid", "position", "points"]:
        results[col] = pd.to_numeric(results[col], errors="coerce")
    results["points"] = results["points"].fillna(0.0)

    races["year"] = pd.to_numeric(races["year"], errors="coerce")
    races = races.dropna(subset=["year"]).copy()
    races["year"] = races["year"].astype(int)

    qualifying["position"] = pd.to_numeric(qualifying["position"], errors="coerce")

    # Merge datasets using raceId, driverId, constructorId, and circuitId
    races_with_circuits = pd.merge(
        races,
        circuits[["circuitId", "circuitName", "location", "country"]],
        on="circuitId",
        how="left",
    )

    merged = pd.merge(results, races_with_circuits, on="raceId", how="inner")
    merged = pd.merge(
        merged,
        drivers[["driverId", "driverName", "nationality"]],
        on="driverId",
        how="inner",
    )
    merged = pd.merge(
        merged,
        constructors[["constructorId", "constructorName"]],
        on="constructorId",
        how="inner",
    )
    merged = pd.merge(
        merged,
        qualifying[["raceId", "driverId", "position"]].rename(columns={"position": "qualifyingPosition"}),
        on=["raceId", "driverId"],
        how="left",
    )

    return drivers, constructors, circuits, races, results, qualifying, merged


def show_metric_card(title, value, highlight_red=False):
    """Display a dark metric card."""
    value_class = "metric-value metric-red" if highlight_red else "metric-value"
    st.markdown(
        f"""
        <div class="metric-box">
            <div class="metric-title">{title}</div>
            <div class="{value_class}">{value}</div>
        </div>
        """,
        unsafe_allow_html=True,
    )


# ---------------------------------------------------------------------------
# 3. Dashboard Sections
# ---------------------------------------------------------------------------
def show_overview(drivers, constructors, races, circuits):
    """Display summary totals for drivers, constructors, races, and circuits."""
    st.subheader("Championship Overview")
    col1, col2, col3, col4 = st.columns(4)
    with col1:
        show_metric_card("Total Drivers", f"{len(drivers):,}")
    with col2:
        show_metric_card("Total Constructors", f"{len(constructors):,}")
    with col3:
        show_metric_card("Total Races", f"{len(races):,}", highlight_red=True)
    with col4:
        show_metric_card("Total Circuits", f"{len(circuits):,}")


def show_driver_analysis(merged):
    """Driver Analysis: Top 5 by wins, driver points comparison, average finishing position."""
    st.header("Driver Analysis")

    driver_list = sorted(merged["driverName"].unique())
    col_a, col_b = st.columns(2)
    with col_a:
        selected_driver = st.selectbox("Select Primary Driver", driver_list, index=0)
    with col_b:
        compare_driver = st.selectbox(
            "Compare With Driver",
            driver_list,
            index=min(1, len(driver_list) - 1),
        )

    # Calculate metrics for selected driver
    driver_data = merged[merged["driverName"] == selected_driver]
    avg_finish = driver_data["position"].mean()
    total_points = float(driver_data["points"].sum())
    total_wins = int((driver_data["position"] == 1).sum())

    m1, m2, m3 = st.columns(3)
    with m1:
        show_metric_card(f"{selected_driver} — Wins", f"{total_wins}", highlight_red=True)
    with m2:
        show_metric_card(f"{selected_driver} — Total Points", f"{total_points:,.1f}")
    with m3:
        avg_text = f"P{avg_finish:.2f}" if not np.isnan(avg_finish) else "N/A"
        show_metric_card("Average Finishing Position", avg_text)

    # Charts: Top 5 Drivers by Wins (Bar Chart) + Driver Points Comparison (Line Graph)
    c1, c2 = st.columns(2)

    with c1:
        wins_by_driver = (
            merged[merged["position"] == 1]
            .groupby("driverName")
            .size()
            .sort_values(ascending=False)
            .head(5)
        )
        fig, ax = plt.subplots(figsize=(6.5, 4))
        if not wins_by_driver.empty:
            ax.bar(wins_by_driver.index, wins_by_driver.values, color="#E10600")
            ax.set_title("Top 5 Drivers by Race Wins", fontsize=12, fontweight="bold")
            ax.set_xlabel("Driver")
            ax.set_ylabel("Wins")
            ax.grid(axis="y")
            plt.xticks(rotation=20, ha="right")
        else:
            ax.text(0.5, 0.5, "No race win records found", ha="center", va="center")
        plt.tight_layout()
        st.pyplot(fig)

    with c2:
        fig, ax = plt.subplots(figsize=(6.5, 4))
        trend_1 = driver_data.groupby("year")["points"].sum()
        ax.plot(trend_1.index, trend_1.values, marker="o", color="#E10600", linewidth=2, label=selected_driver)

        if compare_driver != selected_driver:
            compare_data = merged[merged["driverName"] == compare_driver]
            trend_2 = compare_data.groupby("year")["points"].sum()
            ax.plot(trend_2.index, trend_2.values, marker="s", color="#FFFFFF", linewidth=2, label=compare_driver)

        ax.set_title("Driver Points Comparison by Season", fontsize=12, fontweight="bold")
        ax.set_xlabel("Season Year")
        ax.set_ylabel("Points")
        ax.legend()
        ax.grid(True)
        plt.tight_layout()
        st.pyplot(fig)


def show_constructor_analysis(merged):
    """Constructor Analysis: Top 5 constructors by wins and team points comparison."""
    st.header("Constructor Analysis")

    teams = sorted(merged["constructorName"].unique())
    selected_teams = st.multiselect(
        "Select Constructors to Compare",
        teams,
        default=teams[: min(5, len(teams))],
    )

    if not selected_teams:
        st.info("Select at least one constructor from the dropdown above.")
        return

    c1, c2 = st.columns(2)

    with c1:
        wins_by_team = (
            merged[merged["position"] == 1]
            .groupby("constructorName")
            .size()
            .sort_values(ascending=False)
            .head(5)
        )
        fig, ax = plt.subplots(figsize=(6.5, 4))
        if not wins_by_team.empty:
            ax.bar(wins_by_team.index, wins_by_team.values, color="#E10600")
            ax.set_title("Top 5 Constructors by Race Wins", fontsize=12, fontweight="bold")
            ax.set_xlabel("Constructor")
            ax.set_ylabel("Wins")
            ax.grid(axis="y")
            plt.xticks(rotation=20, ha="right")
        else:
            ax.text(0.5, 0.5, "No constructor win records found", ha="center", va="center")
        plt.tight_layout()
        st.pyplot(fig)

    with c2:
        team_points = (
            merged[merged["constructorName"].isin(selected_teams)]
            .groupby("constructorName")["points"]
            .sum()
            .sort_values(ascending=False)
        )
        fig, ax = plt.subplots(figsize=(6.5, 4))
        if not team_points.empty and team_points.sum() > 0:
            colors = ["#E10600", "#FFFFFF", "#9CA3AF", "#DC2626", "#6B7280", "#EF4444"]
            ax.pie(
                team_points.values,
                labels=team_points.index,
                autopct="%1.1f%%",
                startangle=140,
                colors=colors[: len(team_points)],
            )
            ax.set_title("Team Points Comparison (Share)", fontsize=12, fontweight="bold")
        else:
            ax.text(0.5, 0.5, "No points scored for selected teams", ha="center", va="center")
        plt.tight_layout()
        st.pyplot(fig)


def show_race_analysis(races, circuits):
    """Race Analysis: Number of races per season and circuit statistics."""
    st.header("Race Analysis")

    race_circuits = pd.merge(races, circuits, on="circuitId", how="left")
    years = ["All Seasons"] + [str(y) for y in sorted(race_circuits["year"].unique(), reverse=True)]
    selected_year = st.selectbox("Filter Races by Season", years)

    filtered = race_circuits if selected_year == "All Seasons" else race_circuits[race_circuits["year"] == int(selected_year)]

    c1, c2 = st.columns(2)

    with c1:
        races_per_season = race_circuits.groupby("year").size()
        fig, ax = plt.subplots(figsize=(6.5, 4))
        ax.plot(races_per_season.index, races_per_season.values, marker="o", color="#E10600", linewidth=2)
        ax.set_title("Number of Races per Season", fontsize=12, fontweight="bold")
        ax.set_xlabel("Season Year")
        ax.set_ylabel("Number of Races")
        ax.grid(True)
        plt.tight_layout()
        st.pyplot(fig)

    with c2:
        top_circuits = filtered["circuitName"].value_counts().head(8).sort_values(ascending=True)
        fig, ax = plt.subplots(figsize=(6.5, 4))
        if not top_circuits.empty:
            ax.barh(top_circuits.index, top_circuits.values, color="#E10600")
            ax.set_title("Circuit Statistics (Most Races Hosted)", fontsize=12, fontweight="bold")
            ax.set_xlabel("Races Held")
            ax.set_ylabel("Circuit")
            ax.grid(axis="x")
        plt.tight_layout()
        st.pyplot(fig)

    circuit_summary = (
        filtered.groupby(["circuitName", "location", "country"])
        .size()
        .reset_index(name="Races Held")
        .sort_values(by="Races Held", ascending=False)
    )
    st.dataframe(circuit_summary, use_container_width=True, hide_index=True)


# ---------------------------------------------------------------------------
# 4. Main Application Entry Point
# ---------------------------------------------------------------------------
def main():
    st.title("FORMULA 1 CHAMPIONSHIP ANALYTICS")
    st.caption("Historical Formula 1 Data Analysis Dashboard")

    with st.sidebar:
        st.markdown("## 🏁 F1 Analytics")
        uploaded_files = st.file_uploader(
            "Upload the 6 CSV datasets",
            type=["csv"],
            accept_multiple_files=True,
        )
        section = st.selectbox(
            "Select Dashboard Section",
            ["All Sections", "Driver Analysis", "Constructor Analysis", "Race Analysis"],
        )

    dataframes = load_csv_files(uploaded_files)
    missing_files = [f for f in REQUIRED_FILES if f not in dataframes]

    if missing_files:
        st.warning("Required Formula 1 CSV datasets are missing.")
        st.markdown(
            "Please upload all six CSV files in the sidebar or place them inside a `datasets/` folder next to `app.py`:"
        )
        for fname in missing_files:
            st.markdown(f"- `{fname}`")
        st.stop()

    dataframes = standardize_column_names(dataframes)
    drivers, constructors, circuits, races, results, qualifying, merged = clean_and_merge_data(dataframes)

    if merged.empty:
        st.error("The loaded CSV files could not be merged. Please verify matching IDs across files.")
        st.stop()

    show_overview(drivers, constructors, races, circuits)
    st.divider()

    if section in ("All Sections", "Driver Analysis"):
        show_driver_analysis(merged)
        st.divider()

    if section in ("All Sections", "Constructor Analysis"):
        show_constructor_analysis(merged)
        st.divider()

    if section in ("All Sections", "Race Analysis"):
        show_race_analysis(races, circuits)


if __name__ == "__main__":
    main()
