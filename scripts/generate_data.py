import csv
import os
import random
from datetime import datetime, timedelta

random.seed(42)  # For reproducibility

PROVINCES = [
    ("Gauteng", 0.85),
    ("Western Cape", 1.35),
    ("Eastern Cape", 0.8),
    ("KwaZulu-Natal", 0.9),
    ("Mpumalanga", 1.5),
    ("Free State", 0.90),
    ("Northern Cape", 0.34),
    ("Limpopo", 1.10),
    ("North West", 0.75)
]

STAGES = [
    (1, 1000, 2.5),
    (2, 2000, 3.0),
    (3, 3000, 3.5),
    (4, 4000, 4.0),
    (5, 5000, 4.5),
    (6, 6000, 5.0),
    (7, 7000, 5.5),
    (8, 8000, 6.0),
    (9, 9000, 6.5)
]

def generate_csv(output_path="data/raw_grid_logs.csv", rows=360):
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    start_date = datetime(2026, 1, 1)
    with open(output_path, mode="w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["log_id", "date", "month", "province", "stage", "mw_shed", "outage_hours"])
        for i in range(1, rows + 1):
            dt = start_date + timedelta(days=random.randint(0, 330))
            province, factor = random.choice(PROVINCES)
            stage, base_mw, base_hours = random.choice(STAGES)
            mw_shed = round(base_mw * factor * random.uniform(0.9, 1.1))
            outage_hours = round(base_hours * factor * random.uniform(0.85, 1.15), 1)
            writer.writerow([f"LOG-{i:04d}", dt.strftime("%Y-%m-%d"), dt.strftime("%Y-%m"), province, stage, mw_shed, outage_hours])
    print(f"Generated {rows} records in {output_path}")

if __name__ == "__main__":
    generate_csv()

