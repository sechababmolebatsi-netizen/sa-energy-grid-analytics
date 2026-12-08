import csv
import json
import os
import sqlite3
from datetime import datetime

def run_etl(csv_path="data/raw_grid_logs.csv", db_path="data/grid_analytics.db", json_out="web/dashboard_data.json"):
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = sqlite3.connect(db_path)
    cur = conn.cursor()

    cur.execute("DROP TABLE IF EXISTS grid_outages;")
    cur.execute("""
        CREATE TABLE grid_outages (
            log_id TEXT PRIMARY KEY,
            log_date TEXT NOT NULL,
            log_month TEXT NOT NULL,
            province TEXT NOT NULL,
            stage INTEGER NOT NULL,
            mw_shed INTEGER NOT NULL,
            outage_hours REAL NOT NULL
        );
    """)

    with open(csv_path, mode="r", encoding="utf-8") as f:
        records = [
            (r["log_id"], r["date"], r["month"], r["province"], int(r["stage"]), int(r["mw_shed"]), float(r["outage_hours"]))
            for r in csv.DictReader(f)
        ]
    cur.executemany("INSERT INTO grid_outages VALUES (?, ?, ?, ?, ?, ?, ?);", records)
    conn.commit()

    cur.execute("SELECT COUNT(*), ROUND(SUM(outage_hours), 1), ROUND(AVG(stage), 2), MAX(mw_shed) FROM grid_outages;")
    kpi = cur.fetchone()

    cur.execute("""
        SELECT province, COUNT(*), ROUND(SUM(outage_hours), 1), ROUND(AVG(mw_shed), 0)
        FROM grid_outages GROUP BY province ORDER BY SUM(outage_hours) DESC;
    """)
    by_province = [{"province": r[0], "events": r[1], "total_hours": r[2], "avg_mw": int(r[3])} for r in cur.fetchall()]

    cur.execute("""
        SELECT log_month, ROUND(SUM(outage_hours), 1), ROUND(AVG(stage), 2)
        FROM grid_outages GROUP BY log_month ORDER BY log_month ASC;
    """)
    by_month = [{"month": r[0], "total_hours": r[1], "avg_stage": r[2]} for r in cur.fetchall()]

    cur.execute("SELECT 'Stage ' || stage, COUNT(*) FROM grid_outages GROUP BY stage ORDER BY stage ASC;")
    by_stage = [{"stage": r[0], "count": r[1]} for r in cur.fetchall()]

    conn.close()

    payload = {
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "kpis": {"total_events": kpi[0], "total_hours": kpi[1], "avg_stage": kpi[2], "peak_mw_shed": kpi[3]},
        "by_province": by_province,
        "by_month": by_month,
        "by_stage": by_stage,
    }

    with open(json_out, "w", encoding="utf-8") as out:
        json.dump(payload, out, indent=2)
    print(f"ETL complete -> {db_path} & {json_out}")

if __name__ == "__main__":
    run_etl()
