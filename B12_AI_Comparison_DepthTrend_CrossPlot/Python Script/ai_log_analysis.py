from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd


BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent
DEFAULT_WINDOW_M = 30.0
DEFAULT_MIN_PERIOD_FRACTION = 0.25
DEFAULT_USE_CENTERED_MOVING_AVERAGE = True
DEFAULT_OUTLIER_IQR_MULTIPLIER = 3.0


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
                PROJECT_DIR / "Input" / file_path.name,
            ]
        )

    for candidate in candidate_paths:
        if candidate.exists():
            return candidate.resolve()

    raise FileNotFoundError(
        "Could not find input file. Tried: "
        + ", ".join(str(path) for path in candidate_paths)
    )


def mean_absolute_error(y_true: pd.Series | np.ndarray, y_pred: pd.Series | np.ndarray) -> float:
    return float(np.abs(np.asarray(y_true) - np.asarray(y_pred)).mean())


def r2_score(y_true: pd.Series | np.ndarray, y_pred: pd.Series | np.ndarray) -> float:
    y_true = np.asarray(y_true)
    y_pred = np.asarray(y_pred)
    ss_res = float(np.square(y_true - y_pred).sum())
    ss_tot = float(np.square(y_true - y_true.mean()).sum())
    if ss_tot == 0:
        return np.nan
    return 1.0 - (ss_res / ss_tot)


def load_ai_log_data(
    input_file: str | Path,
    sheet_name: str,
) -> tuple[pd.DataFrame, pd.DataFrame]:
    df_input = pd.read_excel(resolve_path(input_file), sheet_name=sheet_name)
    df_raw = (
        df_input[["MD", "AI_from_log", "AI_from_inversion"]]
        .dropna(subset=["MD", "AI_from_log", "AI_from_inversion"])
        .sort_values("MD")
        .reset_index(drop=True)
    )
    return df_input, df_raw


def compute_plot_stats(df: pd.DataFrame, x_col: str, y_col: str) -> tuple[pd.DataFrame, dict[str, float]]:
    aligned = df[[x_col, y_col]].dropna().copy()
    aligned["PctDiff"] = np.where(
        aligned[x_col] != 0,
        (aligned[y_col] - aligned[x_col]).abs() / aligned[x_col].abs() * 100.0,
        np.nan,
    )
    stats = {
        "correlation": float(aligned[x_col].corr(aligned[y_col])),
        "r_squared": float(r2_score(aligned[x_col], aligned[y_col])),
        "mae": float(mean_absolute_error(aligned[x_col], aligned[y_col])),
        "n": int(len(aligned)),
    }
    return aligned, stats


def filter_crossplot_outliers(
    df: pd.DataFrame,
    x_col: str,
    y_col: str,
    iqr_multiplier: float = DEFAULT_OUTLIER_IQR_MULTIPLIER,
) -> tuple[pd.DataFrame, int]:
    filtered = df.copy()
    keep_mask = pd.Series(True, index=filtered.index)

    for column in [x_col, y_col]:
        q1 = float(filtered[column].quantile(0.25))
        q3 = float(filtered[column].quantile(0.75))
        iqr = q3 - q1

        if iqr == 0:
            continue

        lower_bound = q1 - (iqr_multiplier * iqr)
        upper_bound = q3 + (iqr_multiplier * iqr)
        keep_mask &= filtered[column].between(lower_bound, upper_bound)

    filtered = filtered.loc[keep_mask].copy()
    removed_count = int((~keep_mask).sum())
    return filtered, removed_count


def plot_depth_trend(
    df: pd.DataFrame,
    depth_col: str,
    log_col: str,
    inversion_col: str,
    title: str,
) -> None:
    plt.figure(figsize=(7, 8))
    plt.plot(df[log_col], df[depth_col], color="tab:blue", label="AI_from_log")
    plt.plot(df[inversion_col], df[depth_col], color="tab:orange", label="AI_from_inversion")
    plt.gca().invert_yaxis()
    plt.xlabel("Acoustic Impedance")
    plt.ylabel("Depth (MD)")
    plt.title(title)
    plt.legend()
    plt.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.show()


def plot_crossplot(
    df: pd.DataFrame,
    x_col: str,
    y_col: str,
    title: str,
    remove_outliers: bool = False,
    outlier_iqr_multiplier: float = DEFAULT_OUTLIER_IQR_MULTIPLIER,
) -> tuple[pd.DataFrame, dict[str, float]]:
    plot_df, stats = compute_plot_stats(df, x_col, y_col)
    removed_count = 0

    if remove_outliers:
        plot_df, removed_count = filter_crossplot_outliers(
            df=plot_df,
            x_col=x_col,
            y_col=y_col,
            iqr_multiplier=outlier_iqr_multiplier,
        )
        stats = {
            "correlation": float(plot_df[x_col].corr(plot_df[y_col])),
            "r_squared": float(r2_score(plot_df[x_col], plot_df[y_col])),
            "mae": float(mean_absolute_error(plot_df[x_col], plot_df[y_col])),
            "n": int(len(plot_df)),
        }

    min_val = min(plot_df[x_col].min(), plot_df[y_col].min())
    max_val = max(plot_df[x_col].max(), plot_df[y_col].max())
    padding = (max_val - min_val) * 0.05 if max_val > min_val else 1.0

    plt.figure(figsize=(8, 6))
    scatter = plt.scatter(
        plot_df[x_col],
        plot_df[y_col],
        c=plot_df["PctDiff"],
        cmap="coolwarm",
        s=30,
        edgecolor="k",
        linewidth=0.3,
        alpha=0.8,
    )
    cbar = plt.colorbar(scatter)
    cbar.set_label("Percent difference (%)")

    plt.plot(
        [min_val - padding, max_val + padding],
        [min_val - padding, max_val + padding],
        "k--",
        label="1:1 line",
    )

    stats_text = "\n".join(
        [
            f"Correlation: {stats['correlation']:.3f}",
            f"R-squared: {stats['r_squared']:.3f}",
            f"MAE: {stats['mae']:.2f}",
            f"N: {stats['n']}",
            f"Outliers removed: {removed_count}",
        ]
    )

    plt.text(
        0.03,
        0.97,
        stats_text,
        transform=plt.gca().transAxes,
        va="top",
        bbox={"boxstyle": "round", "facecolor": "white", "alpha": 0.85},
    )
    plt.xlabel(x_col)
    plt.ylabel(y_col)
    plt.title(title)
    plt.legend(loc="lower right")
    plt.grid(True, alpha=0.3)
    plt.xlim(min_val - padding, max_val + padding)
    plt.ylim(min_val - padding, max_val + padding)
    plt.tight_layout()
    plt.show()

    print(title)
    print(f"Correlation: {stats['correlation']:.3f}")
    print(f"R-squared: {stats['r_squared']:.3f}")
    print(f"MAE: {stats['mae']:.2f}")
    print(f"N: {stats['n']}")
    print(f"Outliers removed: {removed_count}")
    print()

    return plot_df, stats


def upscale_ai_logs(
    df: pd.DataFrame,
    window_m: float = DEFAULT_WINDOW_M,
    min_period_fraction: float = DEFAULT_MIN_PERIOD_FRACTION,
    centered: bool = DEFAULT_USE_CENTERED_MOVING_AVERAGE,
) -> tuple[pd.DataFrame, int, float]:
    source = df[["MD", "AI_from_log", "AI_from_inversion"]].copy().sort_values("MD")
    depth_step = float(source["MD"].diff().median())
    if pd.isna(depth_step) or depth_step <= 0:
        raise ValueError("Unable to determine a valid MD sampling interval.")

    window_samples = max(1, int(round(window_m / depth_step)))
    min_periods = max(3, int(round(window_samples * min_period_fraction)))

    for column in ["AI_from_log", "AI_from_inversion"]:
        source[f"{column}_ma"] = source[column].rolling(
            window=window_samples,
            center=centered,
            min_periods=min_periods,
        ).mean()

    valid = source.dropna(subset=["AI_from_log_ma", "AI_from_inversion_ma"]).copy()
    valid["Depth_bin_top_m"] = np.floor(valid["MD"] / window_m) * window_m
    valid["Depth_bin_center_m"] = valid["Depth_bin_top_m"] + window_m / 2.0

    df_upscaled = (
        valid.groupby(["Depth_bin_top_m", "Depth_bin_center_m"], as_index=False)
        .agg(
            MD_mean=("MD", "mean"),
            AI_from_log=("AI_from_log_ma", "mean"),
            AI_from_inversion=("AI_from_inversion_ma", "mean"),
        )
        .sort_values("MD_mean")
        .reset_index(drop=True)
    )

    df_upscaled["PctDiff"] = np.where(
        df_upscaled["AI_from_log"] != 0,
        (df_upscaled["AI_from_inversion"] - df_upscaled["AI_from_log"]).abs()
        / df_upscaled["AI_from_log"].abs()
        * 100.0,
        np.nan,
    )
    return df_upscaled, window_samples, depth_step


def run_single_well_ai_analysis(
    input_file: str | Path,
    sheet_name: str,
    upscale_window_m: float = DEFAULT_WINDOW_M,
    min_period_fraction: float = DEFAULT_MIN_PERIOD_FRACTION,
    centered: bool = DEFAULT_USE_CENTERED_MOVING_AVERAGE,
    remove_crossplot_outliers: bool = True,
    outlier_iqr_multiplier: float = DEFAULT_OUTLIER_IQR_MULTIPLIER,
) -> dict[str, object]:
    _, df_raw = load_ai_log_data(input_file=input_file, sheet_name=sheet_name)
    df_upscaled, window_samples, depth_step = upscale_ai_logs(
        df=df_raw,
        window_m=upscale_window_m,
        min_period_fraction=min_period_fraction,
        centered=centered,
    )

    print(f"Loaded sheet: {sheet_name}")
    print(f"Raw overlapping rows: {len(df_raw)}")
    print(f"Raw depth range: {df_raw['MD'].min():.3f} to {df_raw['MD'].max():.3f} m")
    print(f"Estimated MD sampling interval: {depth_step:.3f} m")
    print(f"Upscaling window: {upscale_window_m:.1f} m ({window_samples} samples)")
    print(f"Upscaled rows: {len(df_upscaled)}")
    print()

    plot_depth_trend(
        df=df_raw,
        depth_col="MD",
        log_col="AI_from_log",
        inversion_col="AI_from_inversion",
        title="Depth Trend of AI_from_log and AI_from_inversion (Raw)",
    )
    raw_crossplot_df, raw_stats = plot_crossplot(
        df=df_raw,
        x_col="AI_from_log",
        y_col="AI_from_inversion",
        title="Cross-Plot of AI_from_log vs AI_from_inversion (Raw)",
        remove_outliers=remove_crossplot_outliers,
        outlier_iqr_multiplier=outlier_iqr_multiplier,
    )

    plot_depth_trend(
        df=df_upscaled.rename(columns={"MD_mean": "MD"}),
        depth_col="MD",
        log_col="AI_from_log",
        inversion_col="AI_from_inversion",
        title="Depth Trend of AI_from_log and AI_from_inversion (Upscaled 30 m)",
    )
    upscaled_crossplot_df, upscaled_stats = plot_crossplot(
        df=df_upscaled,
        x_col="AI_from_log",
        y_col="AI_from_inversion",
        title="Cross-Plot of AI_from_log vs AI_from_inversion (Upscaled 30 m)",
        remove_outliers=remove_crossplot_outliers,
        outlier_iqr_multiplier=outlier_iqr_multiplier,
    )

    display_upscaled = df_upscaled[
        ["Depth_bin_center_m", "AI_from_log", "AI_from_inversion", "PctDiff"]
    ].copy()

    return {
        "df_raw": df_raw,
        "df_upscaled": display_upscaled,
        "raw_crossplot_df": raw_crossplot_df,
        "raw_stats": raw_stats,
        "upscaled_crossplot_df": upscaled_crossplot_df,
        "upscaled_stats": upscaled_stats,
        "window_samples": window_samples,
        "depth_step": depth_step,
    }


__all__ = [
    "compute_plot_stats",
    "load_ai_log_data",
    "plot_crossplot",
    "plot_depth_trend",
    "resolve_path",
    "run_single_well_ai_analysis",
    "upscale_ai_logs",
]
