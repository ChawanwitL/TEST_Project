from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd


BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent
FEET_TO_METERS = 0.3048
MICROSECONDS_TO_SECONDS = 1e-6


def resolve_path(path_like: str | Path) -> Path:
    file_path = Path(path_like)
    candidate_paths: list[Path] = []

    if file_path.is_absolute():
        candidate_paths.append(file_path)
    else:
        candidate_paths.extend(
            [
                file_path,
                BASE_DIR / file_path,
                PROJECT_DIR / file_path,
                PROJECT_DIR / file_path.name,
            ]
        )

    for candidate in candidate_paths:
        if candidate.exists():
            return candidate.resolve()

    raise FileNotFoundError(
        "Could not find input file. Tried: "
        + ", ".join(str(path) for path in candidate_paths)
    )


def load_sonic_log(
    input_file: str | Path,
    depth_col: str = "MD",
    sonic_col: str = "P_sonic",
) -> pd.DataFrame:
    df = pd.read_excel(resolve_path(input_file))

    required_columns = [depth_col, sonic_col]
    missing = [column for column in required_columns if column not in df.columns]
    if missing:
        raise ValueError(f"Missing required columns: {missing}")

    cleaned = (
        df.dropna(subset=required_columns)
        .loc[:, required_columns]
        .copy()
        .sort_values(depth_col)
        .set_index(depth_col)
    )
    return cleaned


def sonic_to_velocity(sonic_values: pd.Series) -> pd.Series:
    return FEET_TO_METERS / (sonic_values * MICROSECONDS_TO_SECONDS)


def add_velocity_columns(
    df: pd.DataFrame,
    sonic_col: str = "P_sonic",
    velocity_min: float = 1500.0,
    velocity_max: float = 8000.0,
) -> pd.DataFrame:
    result = df.copy()
    result["Vp"] = sonic_to_velocity(result[sonic_col])
    result = result[result["Vp"].between(velocity_min, velocity_max)].copy()
    if result.empty:
        raise ValueError("No rows left after filtering the velocity range.")
    return result


def depth_window_to_samples(depth_index: pd.Index, window_m: float) -> int:
    depth_step = float(pd.Series(depth_index).diff().median())
    if pd.isna(depth_step) or depth_step <= 0:
        raise ValueError("Unable to determine a valid depth sampling interval.")
    return max(1, int(round(window_m / depth_step)))


def add_moving_average_velocity(
    df: pd.DataFrame,
    window_m: float = 50.0,
    velocity_col: str = "Vp",
    output_col: str = "Vp_ma",
) -> tuple[pd.DataFrame, int]:
    result = df.copy()
    window_samples = depth_window_to_samples(result.index, window_m)
    result[output_col] = result[velocity_col].rolling(window=window_samples, min_periods=1).mean()
    return result, window_samples


def add_frequency_profile(
    df: pd.DataFrame,
    freq_ranges: dict[tuple[float, float], float],
    output_col: str = "f_dom",
) -> pd.DataFrame:
    result = df.copy()
    result[output_col] = pd.NA

    for (depth_min, depth_max), frequency in freq_ranges.items():
        mask = (result.index >= depth_min) & (result.index < depth_max)
        result.loc[mask, output_col] = float(frequency)

    result[output_col] = pd.to_numeric(result[output_col], errors="coerce")
    if result[output_col].isna().any():
        uncovered = result[result[output_col].isna()]
        raise ValueError(
            "Some depth intervals do not have a dominant frequency assigned. "
            f"Uncovered depth range starts at {float(uncovered.index.min())} m."
        )
    return result


def add_seismic_measures(
    df: pd.DataFrame,
    velocity_col: str = "Vp_ma",
    frequency_col: str = "f_dom",
) -> pd.DataFrame:
    result = df.copy()
    result["lambda"] = result[velocity_col] / result[frequency_col]
    result["resolution"] = result["lambda"] / 4.0
    result["detectability"] = result["lambda"] / 8.0
    return result


def format_frequency_label(freq_ranges: dict[tuple[float, float], float]) -> str:
    lines = [f"{depth_min}-{depth_max} m: {frequency:g} Hz" for (depth_min, depth_max), frequency in freq_ranges.items()]
    return "\n".join(lines)


def plot_depth_curve(
    df: pd.DataFrame,
    value_col: str,
    color: str,
    xlabel: str,
    title: str,
    label: str,
) -> None:
    plt.figure(figsize=(6, 8))
    plt.plot(df[value_col], df.index, color=color, label=label)
    plt.gca().invert_yaxis()
    plt.xlabel(xlabel)
    plt.ylabel("Depth (MD)")
    plt.title(title)
    plt.legend(loc="best")
    plt.grid(True)
    plt.show()


def analyze_seismic_resolution(
    input_file: str | Path,
    freq_ranges: dict[tuple[float, float], float],
    window_m: float = 50.0,
    depth_col: str = "MD",
    sonic_col: str = "P_sonic",
    velocity_min: float = 1500.0,
    velocity_max: float = 8000.0,
) -> tuple[pd.DataFrame, str]:
    df = load_sonic_log(input_file=input_file, depth_col=depth_col, sonic_col=sonic_col)
    df = add_velocity_columns(df, sonic_col=sonic_col, velocity_min=velocity_min, velocity_max=velocity_max)
    df, _ = add_moving_average_velocity(df, window_m=window_m)
    df = add_frequency_profile(df, freq_ranges=freq_ranges)
    df = add_seismic_measures(df)
    freq_label = format_frequency_label(freq_ranges)
    return df, freq_label


def plot_seismic_resolution_workflow(df: pd.DataFrame, freq_label: str) -> None:
    plot_depth_curve(
        df=df,
        value_col="Vp_ma",
        color="blue",
        xlabel="P-wave Velocity (m/s)",
        title="Depth Trend of Moving Average Vp",
        label="Vp (moving avg)",
    )
    plot_depth_curve(
        df=df,
        value_col="resolution",
        color="red",
        xlabel="Resolution (m)",
        title="Seismic Resolution vs Depth (variable frequency)",
        label=f"Resolution (lambda/4)\n{freq_label}",
    )
    plot_depth_curve(
        df=df,
        value_col="detectability",
        color="green",
        xlabel="Detectability (m)",
        title="Seismic Detectability vs Depth (variable frequency)",
        label=f"Detectability (lambda/8)\n{freq_label}",
    )


def run_seismic_resolution_workflow(
    input_file: str | Path,
    freq_ranges: dict[tuple[float, float], float],
    window_m: float = 50.0,
    depth_col: str = "MD",
    sonic_col: str = "P_sonic",
    velocity_min: float = 1500.0,
    velocity_max: float = 8000.0,
) -> pd.DataFrame:
    df, freq_label = analyze_seismic_resolution(
        input_file=input_file,
        freq_ranges=freq_ranges,
        window_m=window_m,
        depth_col=depth_col,
        sonic_col=sonic_col,
        velocity_min=velocity_min,
        velocity_max=velocity_max,
    )
    plot_seismic_resolution_workflow(df, freq_label=freq_label)
    return df


__all__ = [
    "add_frequency_profile",
    "add_moving_average_velocity",
    "add_seismic_measures",
    "add_velocity_columns",
    "analyze_seismic_resolution",
    "depth_window_to_samples",
    "format_frequency_label",
    "load_sonic_log",
    "plot_depth_curve",
    "plot_seismic_resolution_workflow",
    "resolve_path",
    "run_seismic_resolution_workflow",
    "sonic_to_velocity",
]
