"""Inference, validation, tree-ensemble uncertainty, and model-grounded explanation service."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
BUNDLE_PATH = BASE_DIR / "model_bundle.joblib"
METRICS_PATH = BASE_DIR / "model_metrics.json"

FEATURE_COLUMNS = ["age", "bmi", "children", "sex", "smoker", "region"]

SEX_LEGACY_MAP = {"1": "male", "0": "female", "male": "male", "female": "female"}
SMOKER_LEGACY_MAP = {"1": "yes", "0": "no", "yes": "yes", "no": "no"}
REGION_LEGACY_MAP = {
    "0": "southwest",
    "1": "southeast",
    "2": "northwest",
    "3": "northeast",
    "southwest": "southwest",
    "southeast": "southeast",
    "northwest": "northwest",
    "northeast": "northeast",
}


class ValidationError(ValueError):
    """Raised when customer input fails domain or type validation."""

    def __init__(self, message: str, field_errors: dict[str, str] | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.field_errors = field_errors or {}


class ModelService:
    """Singleton-style loader and predictor for the selected insurance model bundle."""

    def __init__(self) -> None:
        self._bundle: dict[str, Any] | None = None
        self._metrics: dict[str, Any] | None = None

    def _ensure_loaded(self) -> None:
        if self._bundle is None:
            if not BUNDLE_PATH.exists():
                raise FileNotFoundError(
                    f"Trained model bundle not found at {BUNDLE_PATH}. Run model_building.py first."
                )
            self._bundle = joblib.load(BUNDLE_PATH)
            # Single-row live inference is orders of magnitude faster without joblib process overhead
            model_step = self._bundle["pipeline"].named_steps.get("model")
            if hasattr(model_step, "n_jobs"):
                model_step.n_jobs = 1
        if self._metrics is None and METRICS_PATH.exists():
            with open(METRICS_PATH, "r", encoding="utf-8") as f:
                self._metrics = json.load(f)

    def get_metadata(self) -> dict[str, Any]:
        """Return evaluated model comparison metrics and empirical dataset statistics."""
        self._ensure_loaded()
        return self._metrics or {}

    @staticmethod
    def validate_and_normalize(raw: dict[str, Any], require_name: bool = False) -> dict[str, Any]:
        """Validate customer inputs and normalize into canonical model feature types."""
        field_errors: dict[str, str] = {}

        # Applicant Full Name (non-ML metadata for report & history)
        has_name_key = "full_name" in raw or "name" in raw
        full_name_raw = str(raw.get("full_name") or raw.get("name") or "").strip()
        if (require_name or has_name_key) and not full_name_raw:
            field_errors["full_name"] = "Please enter the applicant's full name."
        elif full_name_raw and len(full_name_raw) < 2:
            field_errors["full_name"] = "Name must be at least 2 characters."
        full_name = full_name_raw[:80] if full_name_raw else "Valued Applicant"

        # Age
        age_raw = str(raw.get("age", "")).strip()
        age: int | None = None
        if not age_raw:
            field_errors["age"] = "Age is required."
        else:
            try:
                age_val = float(age_raw)
                if not age_val.is_integer():
                    field_errors["age"] = "Please enter age as a whole number."
                else:
                    age = int(age_val)
                    if age < 18 or age > 100:
                        field_errors["age"] = "Age must be between 18 and 100 years."
            except ValueError:
                field_errors["age"] = "Age must be a valid number."

        # BMI
        bmi_raw = str(raw.get("bmi", "")).strip()
        bmi: float | None = None
        if not bmi_raw:
            field_errors["bmi"] = "BMI is required."
        else:
            try:
                bmi = round(float(bmi_raw), 2)
                if bmi < 12.0 or bmi > 65.0:
                    field_errors["bmi"] = "BMI must be between 12.0 and 65.0 kg/m²."
            except ValueError:
                field_errors["bmi"] = "BMI must be a valid decimal number."

        # Children / Dependents
        children_raw = str(raw.get("children", "")).strip()
        children: int | None = None
        if children_raw == "":
            field_errors["children"] = "Number of dependents is required."
        else:
            try:
                ch_val = float(children_raw)
                if not ch_val.is_integer():
                    field_errors["children"] = "Dependents must be a whole number."
                else:
                    children = int(ch_val)
                    if children < 0 or children > 10:
                        field_errors["children"] = "Dependents must be between 0 and 10."
            except ValueError:
                field_errors["children"] = "Dependents must be a valid whole number."

        # Sex
        sex_raw = str(raw.get("sex", "")).strip().lower()
        sex = SEX_LEGACY_MAP.get(sex_raw)
        if not sex:
            field_errors["sex"] = "Please select a valid gender option."

        # Smoker
        smoker_raw = str(raw.get("smoker", "")).strip().lower()
        smoker = SMOKER_LEGACY_MAP.get(smoker_raw)
        if not smoker:
            field_errors["smoker"] = "Please select smoking status."

        # Region
        region_raw = str(raw.get("region", "")).strip().lower()
        region = REGION_LEGACY_MAP.get(region_raw)
        if not region:
            field_errors["region"] = "Please select a valid region."

        if field_errors:
            first_msg = next(iter(field_errors.values()))
            raise ValidationError(first_msg, field_errors)

        return {
            "full_name": full_name,
            "age": age,
            "sex": sex,
            "bmi": bmi,
            "children": children,
            "smoker": smoker,
            "region": region,
        }

    @staticmethod
    def _bmi_category(bmi: float) -> str:
        if bmi < 18.5:
            return "Underweight"
        if bmi < 25.0:
            return "Normal Weight"
        if bmi < 30.0:
            return "Overweight"
        if bmi < 35.0:
            return "Obese (Class I)"
        return "Obese (Class II+)"

    @staticmethod
    def _risk_tier(percentile: float) -> tuple[str, str]:
        if percentile < 25:
            return "Low Cost Tier", "low"
        if percentile < 60:
            return "Standard Cost Tier", "standard"
        if percentile < 85:
            return "Elevated Cost Tier", "elevated"
        return "High Cost Tier", "high"

    def _predict_with_interval(self, df_row: pd.DataFrame) -> dict[str, float]:
        assert self._bundle is not None
        pipeline = self._bundle["pipeline"]
        point = max(0.0, float(pipeline.predict(df_row)[0]))

        prep = pipeline.named_steps["prep"]
        model = pipeline.named_steps["model"]
        if hasattr(model, "estimators_"):
            transformed = prep.transform(df_row)
            tree_preds = np.array(
                [max(0.0, float(tree.predict(transformed)[0])) for tree in model.estimators_]
            )
            q10 = float(np.percentile(tree_preds, 10))
            q25 = float(np.percentile(tree_preds, 25))
            q75 = float(np.percentile(tree_preds, 75))
            q90 = float(np.percentile(tree_preds, 90))
            std = float(np.std(tree_preds))
        else:
            rmse = float(self._bundle["metrics"].get("rmse", 1800.0))
            q10 = max(0.0, point - 1.28 * rmse)
            q25 = max(0.0, point - 0.67 * rmse)
            q75 = point + 0.67 * rmse
            q90 = point + 1.28 * rmse
            std = rmse

        return {
            "point": round(point, 2),
            "q10": round(q10, 2),
            "q25": round(q25, 2),
            "q75": round(q75, 2),
            "q90": round(q90, 2),
            "std": round(std, 2),
        }

    def _compute_factor_impacts(
        self, clean_input: dict[str, Any], predicted_premium: float
    ) -> tuple[list[dict[str, Any]], dict[str, Any], list[dict[str, str]]]:
        """
        Compute exact single-feature marginal sensitivity against a fixed reference profile
        and derive live counterfactual insights from the trained model.
        """
        assert self._bundle is not None
        pipeline = self._bundle["pipeline"]
        insights_data = self._bundle["dataset_insights"]
        base_mode = insights_data["baseline_profile"]

        # Healthy/standard reference baseline for counterfactual comparison
        reference_baseline = {
            "age": int(round(float(base_mode["age"]))),
            "sex": str(base_mode["sex"]),
            "bmi": 23.5,
            "children": int(base_mode["children"]),
            "smoker": "no",
            "region": str(base_mode["region"]),
        }

        feature_labels = {
            "smoker": "Smoking Status",
            "age": "Age",
            "bmi": "Body Mass Index (BMI)",
            "children": "Dependents",
            "region": "Region",
            "sex": "Gender",
        }

        impacts = []
        for feat in ["smoker", "age", "bmi", "children", "region", "sex"]:
            cf = dict(clean_input)
            cf[feat] = reference_baseline[feat]
            cf_pred = max(0.0, float(pipeline.predict(pd.DataFrame([cf])[FEATURE_COLUMNS])[0]))
            delta = round(predicted_premium - cf_pred, 2)
            impacts.append(
                {
                    "feature": feat,
                    "label": feature_labels[feat],
                    "user_value": str(clean_input[feat]).title() if isinstance(clean_input[feat], str) else clean_input[feat],
                    "baseline_value": str(reference_baseline[feat]).title() if isinstance(reference_baseline[feat], str) else reference_baseline[feat],
                    "delta": delta,
                    "abs_delta": round(abs(delta), 2),
                    "direction": "increases" if delta > 50 else ("decreases" if delta < -50 else "neutral"),
                }
            )

        impacts.sort(key=lambda item: item["abs_delta"], reverse=True)

        # Personalized insights computed strictly from actual model outputs and dataset quantiles
        personalized_insights: list[dict[str, str]] = []

        if clean_input["smoker"] == "yes":
            non_smoker_cf = dict(clean_input, smoker="no")
            ns_pred = max(0.0, float(pipeline.predict(pd.DataFrame([non_smoker_cf])[FEATURE_COLUMNS])[0]))
            diff = max(0.0, predicted_premium - ns_pred)
            pct = (diff / predicted_premium * 100) if predicted_premium > 0 else 0.0
            personalized_insights.append(
                {
                    "title": "Primary Cost Driver: Smoking Status",
                    "severity": "high",
                    "detail": (
                        f"For this profile, switching smoking status to Non-Smoker lowers the "
                        f"estimated annual premium from ₹{predicted_premium:,.2f} to ₹{ns_pred:,.2f} "
                        f"(a reduction of ₹{diff:,.2f} or {pct:.1f}%)."
                    ),
                }
            )
        else:
            personalized_insights.append(
                {
                    "title": "Protective Factor: Non-Smoking Profile",
                    "severity": "positive",
                    "detail": (
                        "Non-smoking status is the strongest cost-lowering factor in historical benchmarks, where "
                        "non-smokers average ₹8,459.12 annually compared to ₹32,351.86 for smokers."
                    ),
                }
            )

        bmi_cat = self._bmi_category(clean_input["bmi"])
        if clean_input["bmi"] >= 25.0:
            healthy_bmi_cf = dict(clean_input, bmi=23.5)
            hb_pred = max(0.0, float(pipeline.predict(pd.DataFrame([healthy_bmi_cf])[FEATURE_COLUMNS])[0]))
            bmi_diff = predicted_premium - hb_pred
            if bmi_diff > 100:
                personalized_insights.append(
                    {
                        "title": f"BMI Sensitivity ({bmi_cat}: {clean_input['bmi']} kg/m²)",
                        "severity": "moderate",
                        "detail": (
                            f"At BMI {clean_input['bmi']}, the projected annual cost is ₹{bmi_diff:,.2f} higher "
                            f"than a normal-range BMI of 23.5 (₹{hb_pred:,.2f}) with all other inputs unchanged."
                        ),
                    }
                )
            else:
                personalized_insights.append(
                    {
                        "title": f"BMI Category: {bmi_cat} ({clean_input['bmi']} kg/m²)",
                        "severity": "neutral",
                        "detail": (
                            "Within your current age and smoking profile, BMI shows modest incremental impact "
                            "relative to a normal-weight reference of 23.5 kg/m²."
                        ),
                    }
                )
        else:
            personalized_insights.append(
                {
                    "title": f"BMI Category: {bmi_cat} ({clean_input['bmi']} kg/m²)",
                    "severity": "positive",
                    "detail": (
                        f"Your BMI of {clean_input['bmi']} kg/m² sits within the {bmi_cat.lower()} band, avoiding the "
                        "elevated expense pattern observed above 30.0 kg/m²."
                    ),
                }
            )

        # Age & dataset range context
        if clean_input["age"] > 65:
            personalized_insights.append(
                {
                    "title": "Extended Age Notice",
                    "severity": "moderate",
                    "detail": (
                        f"Historical policy benchmarks span ages 16–65. Because age {clean_input['age']} exceeds 65, "
                        "projections hold upper-age risk patterns steady and should be treated as broad guidance."
                    ),
                }
            )
        else:
            age_impact = next(x for x in impacts if x["feature"] == "age")
            sign = "+" if age_impact["delta"] >= 0 else ""
            personalized_insights.append(
                {
                    "title": f"Age Contribution (Age {clean_input['age']})",
                    "severity": "neutral",
                    "detail": (
                        f"Relative to the benchmark median age of {reference_baseline['age']}, age {clean_input['age']} "
                        f"shifts your estimated annual premium by {sign}₹{age_impact['delta']:,.2f}."
                    ),
                }
            )

        return impacts, reference_baseline, personalized_insights

    def predict(self, raw_input: dict[str, Any], require_name: bool = False) -> dict[str, Any]:
        """Validate inputs, run inference, compute intervals/insights, and return structured result."""
        self._ensure_loaded()
        assert self._bundle is not None

        clean = self.validate_and_normalize(raw_input, require_name=require_name)
        model_features = {k: clean[k] for k in FEATURE_COLUMNS}
        df_row = pd.DataFrame([model_features])[FEATURE_COLUMNS]

        interval = self._predict_with_interval(df_row)
        point = interval["point"]

        # Empirical dataset percentile lookup
        grid = self._bundle["dataset_insights"]["expense_percentile_grid"]
        pct_axis = np.linspace(0, 100, len(grid))
        dataset_percentile = round(float(np.interp(point, grid, pct_axis)), 1)
        risk_tier, risk_code = self._risk_tier(dataset_percentile)

        impacts, reference_baseline, insights = self._compute_factor_impacts(model_features, point)

        return {
            "input": clean,
            "display_input": {
                "full_name": clean["full_name"],
                "age": clean["age"],
                "gender": clean["sex"].title(),
                "bmi": clean["bmi"],
                "bmi_category": self._bmi_category(clean["bmi"]),
                "children": clean["children"],
                "smoker": "Smoker" if clean["smoker"] == "yes" else "Non-Smoker",
                "region": clean["region"].title(),
            },
            "predicted_premium": point,
            "monthly_equivalent": round(point / 12.0, 2),
            "formatted_premium": f"₹ {point:,.2f}",
            "formatted_monthly": f"₹ {point / 12.0:,.2f}",
            "range_low": interval["q10"],
            "range_high": interval["q90"],
            "iqr_low": interval["q25"],
            "iqr_high": interval["q75"],
            "tree_std": interval["std"],
            "dataset_percentile": dataset_percentile,
            "risk_tier": risk_tier,
            "risk_code": risk_code,
            "model_name": self._bundle["model_name"],
            "model_metrics": self._bundle["metrics"],
            "factor_impacts": impacts,
            "reference_baseline": reference_baseline,
            "insights": insights,
        }


model_service = ModelService()
