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


class InsurixPlatformTests(unittest.TestCase):
    def setUp(self) -> None:
        app.config["TESTING"] = True
        self.client = app.test_client()
        clear_predictions()

    def tearDown(self) -> None:
        clear_predictions()

    def test_all_pages_render_ok(self) -> None:
        customer_pages = [
            ("/", b"Insurance, Made"),
            ("/calculator", b"Insurance Premium Calculator"),
            ("/compare", b"Compare Insurance Profiles"),
            ("/dashboard", b"Prediction Analytics"),
        ]
        for path, expected_text in customer_pages:
            resp = self.client.get(path)
            self.assertEqual(resp.status_code, 200, f"Failed page {path}")
            self.assertIn(expected_text, resp.data)
            self.assertIn(b"INSURIX", resp.data)
            # Ensure zero ML technical leakage on customer-facing pages
            for forbidden in [
                b"Random Forest",
                b"R\xc2\xb2",
                b"0.9805",
                b"K-Nearest Neighbors",
                b"Select Algorithm",
                b"RMSE",
                b"SQLite",
            ]:
                self.assertNotIn(forbidden, resp.data, f"Unexpected {forbidden!r} on {path}")

        # Methodology retains technical evaluation details
        meth = self.client.get("/methodology")
        self.assertEqual(meth.status_code, 200)
        self.assertIn(b"Algorithm Benchmark Comparison", meth.data)
        self.assertIn(b"Random Forest", meth.data)
        self.assertIn(b"0.9805", meth.data)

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
            "full_name": "Ananya Verma",
            "age": 34,
            "sex": "female",
            "bmi": 23.2,
            "children": 1,
            "smoker": "no",
            "region": "southwest",
        }
        smoker = {
            "full_name": "Rohan Kulkarni",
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
        self.assertEqual(d1["result"]["display_input"]["full_name"], "Ananya Verma")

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
        self.assertEqual(saved["full_name"], "Ananya Verma")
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
            {"full_name": "", "age": 30, "sex": "male", "bmi": 24, "children": 0, "smoker": "no", "region": "southwest"},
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
        comp_payload = {
            "mode": "profiles",
            "scenarios": [
                {"label": "Arpita", "age": 21, "sex": "female", "bmi": 18.0, "children": 0, "smoker": "no", "region": "northwest"},
                {"label": "Anisha", "age": 35, "sex": "female", "bmi": 29.5, "children": 1, "smoker": "yes", "region": "southeast"},
            ],
        }
        comp_resp = self.client.post("/api/compare", json=comp_payload)
        self.assertEqual(comp_resp.status_code, 200)
        cdata = comp_resp.get_json()
        self.assertEqual(len(cdata["scenarios"]), 2)
        self.assertEqual(cdata["summary"]["lowest_label"], "Arpita")
        self.assertEqual(cdata["summary"]["highest_label"], "Anisha")
        self.assertGreater(cdata["summary"]["spread_amount"], 10000)

        # Comparison PDF report (side-by-side Arpita vs Anisha)
        cmp_pdf_resp = self.client.post("/api/compare/report", json=comp_payload)
        self.assertEqual(cmp_pdf_resp.status_code, 200)
        self.assertEqual(cmp_pdf_resp.mimetype, "application/pdf")
        self.assertTrue(cmp_pdf_resp.data.startswith(b"%PDF-"))

        # Live PDF without saving to DB (and ensure no #CUSTOM report ID)
        pdf_resp = self.client.post(
            "/api/report",
            json={"full_name": "Arpita", "age": 42, "sex": "male", "bmi": 24.0, "children": 1, "smoker": "no", "region": "southeast"},
        )
        self.assertEqual(pdf_resp.status_code, 200)
        self.assertTrue(pdf_resp.data.startswith(b"%PDF-"))
        self.assertNotIn(b"#CUSTOM", pdf_resp.data)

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
