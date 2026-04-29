from pathlib import Path

import lasio
import pandas as pd


def read_las_file(input_path, depth_mnemonic="DEPTH"):
    """Read a LAS file and normalize the depth column name."""
    input_path = Path(input_path)
    if not input_path.exists():
        raise FileNotFoundError(f"Input LAS file not found: {input_path}")

    las = lasio.read(str(input_path))
    df = las.df().reset_index()

    if df.columns[0] != depth_mnemonic:
        df = df.rename(columns={df.columns[0]: depth_mnemonic})

    if depth_mnemonic not in df.columns:
        raise ValueError(
            f"Depth column '{depth_mnemonic}' not found. "
            f"Available columns: {list(df.columns)}"
        )

    return las, df


def filter_depth_intervals(df, bad_intervals, depth_mnemonic="DEPTH"):
    """Remove rows in the specified bad depth intervals."""
    mask_keep = pd.Series(True, index=df.index)
    for top, base in bad_intervals:
        mask_keep &= ~df[depth_mnemonic].between(top, base, inclusive="both")

    df_filtered = df.loc[mask_keep].copy()
    if df_filtered.empty:
        raise ValueError("All rows were removed. Please check your bad_intervals.")

    return df_filtered


def build_las_from_dataframe(las, df_filtered, depth_mnemonic="DEPTH"):
    """Build a new LAS file from filtered DataFrame rows and preserve metadata."""
    new_las = lasio.LASFile()
    new_las.version = las.version
    new_las.well = las.well
    new_las.params = las.params
    new_las.other = las.other

    new_las.well.STRT.value = float(df_filtered[depth_mnemonic].iloc[0])
    new_las.well.STOP.value = float(df_filtered[depth_mnemonic].iloc[-1])

    if len(df_filtered) > 1:
        step_val = float(df_filtered[depth_mnemonic].iloc[1] - df_filtered[depth_mnemonic].iloc[0])
        new_las.well.STEP.value = step_val

    original_curve_map = {curve.mnemonic: curve for curve in las.curves}
    for column in df_filtered.columns:
        if column in original_curve_map:
            curve = original_curve_map[column]
            new_las.append_curve(
                curve.mnemonic,
                df_filtered[column].values,
                unit=curve.unit,
                descr=curve.descr,
                value=curve.value,
            )
        else:
            new_las.append_curve(
                column,
                df_filtered[column].values,
                unit="",
                descr="",
            )

    return new_las


def save_las(new_las, output_path, version=2):
    """Write the new LAS file to disk."""
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    new_las.write(str(output_path), version=version)
    return output_path


def parse_interval_list(interval_strings):
    """Parse strings like ['0,620', '850,910'] into a list of interval tuples."""
    intervals = []
    for raw in interval_strings:
        parts = [part.strip() for part in raw.split(",") if part.strip()]
        if len(parts) != 2:
            raise ValueError(
                f"Invalid interval '{raw}'. Expected format 'top,base'."
            )
        intervals.append((float(parts[0]), float(parts[1])))
    return intervals
