import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

def scatter_plot_and_correlation_by_depth_range(df, depth_min=None, depth_max=None, bin_size=20):
    """
    Calculate correlation between Log_MA and Inversion AI within a depth range,
    resampled into bins, and plot scatter.
    """
    # --- 1. If no depth range provided, use full range ---
    if depth_min is None:
        depth_min = df['Depth'].min()
    if depth_max is None:
        depth_max = df['Depth'].max()

    # --- 2. Filter by depth range ---
    df_interval = df[(df['Depth'] >= depth_min) & (df['Depth'] <= depth_max)]
    df_interval = df_interval.dropna(subset=['Log_MA','Inversion'])

    # --- 3. Resample into bins ---
    bins = np.arange(depth_min, depth_max + bin_size, bin_size)
    df_interval['Depth_bin'] = pd.cut(df_interval['Depth'], bins)

    df_resampled = df_interval.groupby('Depth_bin').agg({
        'Log_MA': 'mean',
        'Inversion': 'mean'
    }).reset_index()

    # --- 4. Calculate correlation ---
    correlation = df_resampled['Log_MA'].corr(df_resampled['Inversion'])
    print(f"Correlation between Log AI and Inversion AI "
          f"({depth_min}-{depth_max} mMD, {bin_size} m bins): {correlation:.3f}")

    # --- 5. Scatter plot ---
    plt.figure(figsize=(6,6))
    plt.scatter(df_resampled['Log_MA'], df_resampled['Inversion'], alpha=0.8, color='purple')
    plt.xlabel(f'Upscaled Log AI ({bin_size} m bins)')
    plt.ylabel(f'Inversion AI ({bin_size} m bins)')
    plt.title(f'Log vs Inversion AI ({depth_min}-{depth_max} mMD)\nCorrelation = {correlation:.3f}')
    plt.grid(True)
    plt.show()

    return df_resampled, correlation


def depth_trend_plot_overlay(df_resampled, depth_min=None, depth_max=None, bin_size=20):
    """
    Plot depth-wise overlay of resampled Log AI and Inversion AI.

    Parameters:
        df_resampled (pd.DataFrame): DataFrame with 'Log_MA', 'Inversion', and 'Depth_bin' columns.
        depth_min (float, optional): Minimum depth for title annotation.
        depth_max (float, optional): Maximum depth for title annotation.
        bin_size (float, optional): Bin size in meters (default = 20).
    """
    # Get bin centers for plotting
    bin_centers = [interval.mid for interval in df_resampled['Depth_bin']]

    plt.figure(figsize=(6,8))
    plt.plot(df_resampled['Log_MA'], bin_centers, label=f'Upscaled Log AI ({bin_size} m bins)', color='red')
    plt.plot(df_resampled['Inversion'], bin_centers, label=f'Inversion AI ({bin_size} m bins)', color='blue', alpha=0.7)
    plt.gca().invert_yaxis()
    plt.xlabel('AI')
    plt.ylabel('Depth (m)')
    plt.legend()

    # Build title dynamically
    title = f'Upscaled Log AI vs Inversion AI ({bin_size} m bins)'
    if depth_min is not None and depth_max is not None:
        title = f'Upscaled Log AI vs Inversion AI ({depth_min}-{depth_max} mMD, {bin_size} m bins)'
    plt.title(title)

    plt.show()

def correlation_and_plots(df, depth_min=None, depth_max=None, bin_size=20):
    df_resampled, correlation = scatter_plot_and_correlation_by_depth_range(df, depth_min, depth_max, bin_size)
    depth_trend_plot_overlay(df_resampled, depth_min, depth_max, bin_size)
    return df_resampled, correlation

