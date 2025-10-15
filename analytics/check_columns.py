import pandas as pd

# Load just the first few rows to check column names
ice_df = pd.read_csv('data/ice_stops_master_updated-2.csv', nrows=5)
ev_df = pd.read_csv('data/ev_stops_master_updated-2.csv', nrows=5)

print("=" * 60)
print("ICE CSV COLUMNS:")
print("=" * 60)
for i, col in enumerate(ice_df.columns, 1):
    print(f"{i}. '{col}'")

print("\n" + "=" * 60)
print("EV CSV COLUMNS:")
print("=" * 60)
for i, col in enumerate(ev_df.columns, 1):
    print(f"{i}. '{col}'")

print("\n" + "=" * 60)
print("SAMPLE DATA (First Row):")
print("=" * 60)
print(ice_df.iloc[0])
