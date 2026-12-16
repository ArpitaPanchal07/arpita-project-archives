"""Comprehensive end-to-end tests for Vericover Insurance Premium Prediction Platform."""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from app import app
from services.db_service import clear_predictions, get_prediction


class VericoverPlatformTests(unittest.TestCase):
    def setUp(self) -> None:
        app.config["TESTING"] = True
        self.client = app.test_client()
        clear_predictions()

    def tearDown(self) -> None:
        clear_predictions()

    def test_all_pages_render_ok(self) -> None:
        for path, expected_text in [
            ("/", b"Calculate Your Premium"),
            ("/calculator", b"Insurance Premium Calculator"),
            ("/compare", b"Side-by-Side Scenario Comparison"),
            ("/dashboard", b"Prediction Analytics"),
            ("/methodology", b"Algorithm Benchmark Comparison"),
        ]:
            resp = self.client.get(path)
            self.assertEqual(resp.status_code, 200, f"Failed page {path}")
            self.assertIn(expected_text, resp.data)
            # Ensure no algorithm dropdown leaked onto customer calculator
            if path == "/calculator":
                self.assertNotIn(b"K-Nearest Neighbors", resp.data)
                self.assertNotIn(b"Select Algorithm", resp.data)

    def test_health_endpoint(self) -> None:
        resp = self.client.get("/api/health")
        self.assertEqual(resp.status_code, 200)
        data = resp.get_json()
        self.assertEqual(data["status"], "ok")
        self.assertEqual(data["selected_model"], "Random Forest")
        self.assertGreater(data["metrics"]["r2_score"], 0.95)

        fav = self.client.get("/favicon.ico")
        self.assertEqual(fav.status_code, 200)

        missing = self.client.get("/nonexistent-page")
        self.assertEqual(missing.status_code, 404)

    def test_predict_api_valid_and_persistence(self) -> None:
        non_smoker = {
            "age": 34,
            "sex": "female",
            "bmi": 23.2,
            "children": 1,
            "smoker": "no",
            "region": "southwest",
        }
        smoker = {
            "age": 34,
            "sex": "female",
            "bmi": 32.5,
            "children": 1,
            "smoker": "yes",
            "region": "southeast",
        }
        r1 = self.client.post("/api/predict", json=non_smoker)
        r2 = self.client.post("/api/predict", json=smoker)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r2.status_code, 200)

        d1 = r1.get_json()
        d2 = r2.get_json()
        self.assertTrue(d1["success"])
        self.assertTrue(d2["success"])

        p1 = d1["result"]["predicted_premium"]
        p2 = d2["result"]["predicted_premium"]
        self.assertGreater(p2, p1 * 2.0)
        self.assertLessEqual(d1["result"]["range_low"], p1)
        self.assertGreaterEqual(d1["result"]["range_high"], p1)
        self.assertEqual(len(d1["result"]["factor_impacts"]), 6)
        self.assertGreaterEqual(len(d1["result"]["insights"]), 2)

        # Verify SQLite persistence and PDF download
        pid = d1["prediction_id"]
        saved = get_prediction(pid)
        self.assertIsNotNone(saved)
        pdf_resp = self.client.get(f"/api/report/{pid}")
        self.assertEqual(pdf_resp.status_code, 200)
        self.assertEqual(pdf_resp.mimetype, "application/pdf")
        self.assertTrue(pdf_resp.data.startswith(b"%PDF-"))

    def test_legacy_form_predict_compatibility(self) -> None:
        resp = self.client.post(
            "/predict",
            data={
                "age": "40",
                "sex": "1",
                "bmi": "27.5",
                "children": "2",
                "smoker": "0",
                "region": "2",
            },
        )
        self.assertEqual(resp.status_code, 200)
        self.assertIn(b"Estimated Annual Premium", resp.data)
        self.assertIn(b"Male", resp.data)
        self.assertIn(b"Northwest", resp.data)

    def test_validation_rejects_invalid_inputs(self) -> None:
        bad_cases = [
            {"age": -5, "sex": "male", "bmi": 24, "children": 0, "smoker": "no", "region": "southwest"},
            {"age": 12, "sex": "male", "bmi": 24, "children": 0, "smoker": "no", "region": "southwest"},
            {"age": 30, "sex": "male", "bmi": -2, "children": 0, "smoker": "no", "region": "southwest"},
            {"age": 30, "sex": "male", "bmi": 24, "children": -1, "smoker": "no", "region": "southwest"},
            {"age": "", "sex": "", "bmi": "", "children": "", "smoker": "", "region": ""},
        ]
        for payload in bad_cases:
            resp = self.client.post("/api/predict", json=payload)
            self.assertEqual(resp.status_code, 400)
            data = resp.get_json()
            self.assertFalse(data["success"])
            self.assertTrue(data["field_errors"])

    def test_compare_and_live_pdf_and_delete(self) -> None:
        comp_resp = self.client.post(
            "/api/compare",
            json={
                "scenarios": [
                    {"label": "Current", "age": 42, "sex": "male", "bmi": 31.0, "children": 1, "smoker": "yes", "region": "southeast"},
                    {"label": "Quit Smoking", "age": 42, "sex": "male", "bmi": 24.0, "children": 1, "smoker": "no", "region": "southeast"},
                ]
            },
        )
        self.assertEqual(comp_resp.status_code, 200)
        cdata = comp_resp.get_json()
        self.assertEqual(len(cdata["scenarios"]), 2)
        self.assertLess(cdata["scenarios"][1]["delta_vs_first"], -10000)

        # Live PDF without saving to DB
        pdf_resp = self.client.post(
            "/api/report",
            json={"age": 42, "sex": "male", "bmi": 24.0, "children": 1, "smoker": "no", "region": "southeast"},
        )
        self.assertEqual(pdf_resp.status_code, 200)
        self.assertTrue(pdf_resp.data.startswith(b"%PDF-"))

        # Check predictions API + delete
        r_pred = self.client.post(
            "/api/predict",
            json={"age": 30, "sex": "male", "bmi": 25.0, "children": 0, "smoker": "no", "region": "northeast"},
        )
        pid = r_pred.get_json()["prediction_id"]
        list_resp = self.client.get("/api/predictions")
        self.assertEqual(list_resp.get_json()["stats"]["total_predictions"], 1)

        del_resp = self.client.delete(f"/api/predictions/{pid}")
        self.assertEqual(del_resp.status_code, 200)
        self.assertEqual(del_resp.get_json()["stats"]["total_predictions"], 0)


if __name__ == "__main__":
    unittest.main(verbosity=2)
