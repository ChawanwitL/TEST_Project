import argparse
from pathlib import Path

from definitions import (
    build_las_from_dataframe,
    filter_depth_intervals,
    parse_interval_list,
    read_las_file,
    save_las,
)


def build_parser():
    parser = argparse.ArgumentParser(
        description="Filter bad depth intervals from a LAS file and save a cleaned version."
    )
    parser.add_argument(
        "--input",
        required=True,
        help="Path to the input LAS file.",
    )
    parser.add_argument(
        "--output",
        required=True,
        help="Path to save the edited LAS file.",
    )
    parser.add_argument(
        "--depth-mnemonic",
        default="DEPTH",
        help="Depth column name in the LAS file (default: DEPTH).",
    )
    parser.add_argument(
        "--remove",
        action="append",
        default=[],
        metavar="TOP,BASE",
        help=(
            "Bad interval to remove, specified as top,base. "
            "Repeat this flag for multiple intervals."
        ),
    )
    return parser


def main(args=None):
    parser = build_parser()
    parsed = parser.parse_args(args=args)

    input_path = Path(parsed.input)
    output_path = Path(parsed.output)
    bad_intervals = parse_interval_list(parsed.remove)

    las, df = read_las_file(input_path, depth_mnemonic=parsed.depth_mnemonic)
    df_filtered = filter_depth_intervals(df, bad_intervals, depth_mnemonic=parsed.depth_mnemonic)
    new_las = build_las_from_dataframe(las, df_filtered, depth_mnemonic=parsed.depth_mnemonic)
    save_las(new_las, output_path)

    print(f"Edited LAS saved to: {output_path}")
    print(f"New start depth: {new_las.well.STRT.value}")
    print(f"New stop depth : {new_las.well.STOP.value}")
    print(f"Rows kept      : {len(df_filtered)}")
    print(f"Rows removed   : {len(df) - len(df_filtered)}")


if __name__ == "__main__":
    main()
