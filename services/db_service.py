"""SQLite persistence layer for logged insurance premium estimates."""

from __future__ import annotations

from contextlib import closing
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent.parent / "predictions.db"


def _get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return closing(conn)


def init_db() -> None:
    """Create the predictions table if missing and migrate columns safely."""
    with _get_conn() as conn:
        with conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS predictions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    created_at TEXT NOT NULL,
                    full_name TEXT NOT NULL DEFAULT 'Valued Applicant',
                    age INTEGER NOT NULL,
                    sex TEXT NOT NULL,
                    bmi REAL NOT NULL,
                    children INTEGER NOT NULL,
                    smoker TEXT NOT NULL,
                    region TEXT NOT NULL,
                    predicted_premium REAL NOT NULL,
                    range_low REAL NOT NULL,
                    range_high REAL NOT NULL,
                    dataset_percentile REAL NOT NULL,
                    risk_tier TEXT NOT NULL,
                    model_name TEXT NOT NULL,
                    analysis_json TEXT NOT NULL
                )
                """
            )
            cols = {
                row["name"]
                for row in conn.execute("PRAGMA table_info(predictions)").fetchall()
            }
            if "full_name" not in cols:
                conn.execute(
                    "ALTER TABLE predictions ADD COLUMN full_name TEXT NOT NULL DEFAULT 'Valued Applicant'"
                )


def save_prediction(payload: dict[str, Any]) -> int:
    """Persist a prediction record and return its inserted row ID."""
    init_db()
    created_at = datetime.now(timezone.utc).isoformat()
    inp = payload["input"]
    disp = payload.get("display_input", {})
    full_name = str(disp.get("full_name") or inp.get("full_name") or "Valued Applicant").strip()[:80]
    with _get_conn() as conn:
        with conn:
            cur = conn.execute(
                """
                INSERT INTO predictions (
                    created_at, full_name, age, sex, bmi, children, smoker, region,
                    predicted_premium, range_low, range_high, dataset_percentile,
                    risk_tier, model_name, analysis_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    created_at,
                    full_name,
                    int(inp["age"]),
                    str(inp["sex"]),
                    float(inp["bmi"]),
                    int(inp["children"]),
                    str(inp["smoker"]),
                    str(inp["region"]),
                    float(payload["predicted_premium"]),
                    float(payload["range_low"]),
                    float(payload["range_high"]),
                    float(payload["dataset_percentile"]),
                    str(payload["risk_tier"]),
                    str(payload["model_name"]),
                    json.dumps(payload),
                ),
            )
            return int(cur.lastrowid)


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    data = dict(row)
    try:
        data["analysis"] = json.loads(data.pop("analysis_json"))
    except Exception:
        data["analysis"] = {}
    return data


def list_predictions(limit: int = 100) -> list[dict[str, Any]]:
    """Return recent logged predictions ordered newest first."""
    init_db()
    with _get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM predictions ORDER BY id DESC LIMIT ?", (limit,)
        ).fetchall()
    return [_row_to_dict(r) for r in rows]


def get_prediction(pred_id: int) -> dict[str, Any] | None:
    """Fetch a single prediction record by ID."""
    init_db()
    with _get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM predictions WHERE id = ?", (pred_id,)
        ).fetchone()
    return _row_to_dict(row) if row else None


def delete_prediction(pred_id: int) -> bool:
    """Delete a prediction record by ID."""
    init_db()
    with _get_conn() as conn:
        with conn:
            cur = conn.execute("DELETE FROM predictions WHERE id = ?", (pred_id,))
            return cur.rowcount > 0


def clear_predictions() -> int:
    """Clear all logged predictions and return number of removed rows."""
    init_db()
    with _get_conn() as conn:
        with conn:
            cur = conn.execute("DELETE FROM predictions")
            return cur.rowcount


def get_dashboard_stats() -> dict[str, Any]:
    """Compute real aggregate statistics from user-logged predictions in SQLite."""
    init_db()
    with _get_conn() as conn:
        agg = conn.execute(
            """
            SELECT
                COUNT(*) AS total_count,
                COALESCE(AVG(predicted_premium), 0) AS avg_premium,
                COALESCE(MIN(predicted_premium), 0) AS min_premium,
                COALESCE(MAX(predicted_premium), 0) AS max_premium,
                SUM(CASE WHEN smoker = 'yes' THEN 1 ELSE 0 END) AS smoker_count
            FROM predictions
            """
        ).fetchone()
        recent = conn.execute(
            "SELECT * FROM predictions ORDER BY id DESC LIMIT 25"
        ).fetchall()
        tier_rows = conn.execute(
            "SELECT risk_tier, COUNT(*) AS cnt FROM predictions GROUP BY risk_tier"
        ).fetchall()

    total = int(agg["total_count"] or 0)
    return {
        "total_predictions": total,
        "average_premium": round(float(agg["avg_premium"] or 0), 2),
        "min_premium": round(float(agg["min_premium"] or 0), 2),
        "max_premium": round(float(agg["max_premium"] or 0), 2),
        "smoker_share_pct": round((int(agg["smoker_count"] or 0) / total) * 100, 1) if total else 0.0,
        "tier_breakdown": {r["risk_tier"]: int(r["cnt"]) for r in tier_rows},
        "recent_predictions": [_row_to_dict(r) for r in recent],
    }
