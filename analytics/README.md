# Analytics Scripts Setup Guide

This directory contains Python scripts that process route simulation data and generate JSON files for the dashboard.

## 📁 Directory Structure

```
analytics/
├── requirements.txt          # Python dependencies
├── run_all_analytics.py      # Master script to run all analytics
├── data/                     # Place your CSV files here
│   ├── ice_stops_master_updated-2.csv
│   └── ev_stops_master_updated-2.csv
├── scripts/                  # Individual analytics scripts
│   ├── overview_analytics.py
│   ├── carbon_emissions_analytics.py
│   ├── route_analysis_analytics.py
│   ├── energy_analysis_analytics.py
│   ├── predictive_insights_analytics.py
│   └── optimization_findings_analytics.py
├── output/                   # Generated JSON files (gitignored)
│   └── *.json
└── utils/                    # Shared utility functions
    └── data_loader.py
```

## 🚀 Setup Instructions

### 1. Install Python Dependencies

```bash
cd analytics
pip install -r requirements.txt
```

Or use a virtual environment (recommended):

```bash
cd analytics
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Place Your CSV Files

Copy your CSV files to `analytics/data/`:
- `ice_stops_master_updated-2.csv`
- `ev_stops_master_updated-2.csv`

### 3. Run Analytics

```bash
python run_all_analytics.py
```

This will:
1. Process both CSV files
2. Generate JSON files in `output/`
3. **Automatically copy** JSON files to `../public/analytics/`
4. Display a summary of generated files

### 4. View Results in Dashboard

The frontend will automatically fetch these JSON files from `/analytics/*.json`

## 📊 Generated Output Files

| File | Dashboard Tab | Contains |
|------|---------------|----------|
| `overview_analytics.json` | Overview | Executive summary, KPIs, vehicle comparison |
| `carbon_emissions_analytics.json` | Carbon Emissions | Emissions by type, road, slope, trends |
| `route_analysis_analytics.json` | Route Analysis | Route rankings, heatmap data, factor importance |
| `energy_analysis_analytics.json` | Energy Analysis | Energy by distance, elevation, road type |
| `predictive_insights_analytics.json` | Predictive Insights | ML model coefficients, feature importance |
| `optimization_findings_analytics.json` | Optimization | Algorithm recommendations, sensitivity |

## 🔄 When to Re-run

Run the analytics script whenever:
- CSV data is updated
- You need fresh insights
- You modify any analytics logic

## 🎯 Data Sources

All metrics are computed from your CSV files:
- **Total Routes**: Row count from CSVs
- **Energy Metrics**: `Energy (kWh)` column
- **Emissions**: `Emissions (kg CO2)` column
- **Efficiency**: Calculated as Energy / Distance
- **ML Predictions**: Random Forest trained on your data

## 🛠️ Customization

To modify analytics:
1. Edit individual scripts in `scripts/`
2. Re-run `python run_all_analytics.py`
3. Changes will reflect immediately in the dashboard

## ❗ Troubleshooting

**"File not found" errors:**
- Ensure CSV files are in `analytics/data/`
- Check filenames match exactly

**Import errors:**
- Run `pip install -r requirements.txt`
- Ensure you're in the analytics directory

**No data showing in dashboard:**
- Check browser console for fetch errors
- Verify files exist in `public/analytics/`
- Clear browser cache

## 📝 Notes

- JSON files are **pre-computed** (batch processing)
- No database or backend required
- Instant page loads (static files)
- Version control friendly
