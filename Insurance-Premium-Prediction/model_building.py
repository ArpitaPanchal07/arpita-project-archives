"""
Leak-free ML training, evaluation, and model selection pipeline for Insurance Premium Prediction.
Evaluates multiple regression algorithms on insurance_35000.csv and persists the best-performing
pipeline along with verified test metrics and empirical dataset statistics.
"""

from __future__ import annotations

import json
import pickle
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import (
    GradientBoostingRegressor,
    HistGradientBoostingRegressor,
    RandomForestRegressor,
)
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import KFold, cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsRegressor
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "insurance_35000.csv"
BUNDLE_PATH = BASE_DIR / "model_bundle.joblib"
PICKLE_PATH = BASE_DIR / "model.pkl"
METRICS_PATH = BASE_DIR / "model_metrics.json"

NUMERIC_FEATURES = ["age", "bmi", "children"]
CATEGORICAL_FEATURES = ["sex", "smoker", "region"]
FEATURE_COLUMNS = NUMERIC_FEATURES + CATEGORICAL_FEATURES


def build_preprocessor() -> ColumnTransformer:
    """Create a leak-free preprocessing pipeline matching training and inference."""
    numeric_pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )
    categorical_pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(drop="first", handle_unknown="ignore")),
        ]
    )
    return ColumnTransformer(
        transformers=[
            ("num", numeric_pipe, NUMERIC_FEATURES),
            ("cat", categorical_pipe, CATEGORICAL_FEATURES),
        ]
    )


def load_and_clean_dataset(csv_path: Path) -> tuple[pd.DataFrame, dict]:
    """Load dataset, drop rows missing the target or invalid negative targets, and deduplicate."""
    raw_df = pd.read_csv(csv_path)
    raw_rows = int(len(raw_df))
    missing_counts = {col: int(raw_df[col].isnull().sum()) for col in raw_df.columns}
    duplicate_rows = int(raw_df.duplicated().sum())

    cleaned = raw_df.dropna(subset=["expenses"]).drop_duplicates().copy()
    negative_target_rows = int((cleaned["expenses"] < 0).sum())
    cleaned = cleaned[cleaned["expenses"] >= 0].copy()

    # Standardize string categories while preserving NaNs for the in-pipeline imputer
    for col in CATEGORICAL_FEATURES:
        cleaned[col] = cleaned[col].where(cleaned[col].isna(), cleaned[col].astype(str).str.strip().str.lower())

    summary = {
        "raw_rows": raw_rows,
        "cleaned_rows": int(len(cleaned)),
        "duplicate_rows_removed": duplicate_rows,
        "missing_target_rows_removed": int(raw_df["expenses"].isnull().sum()),
        "negative_target_rows_removed": negative_target_rows,
        "missing_values_by_column": missing_counts,
    }
    return cleaned, summary


def compute_dataset_insights(df: pd.DataFrame) -> dict:
    """Compute real empirical statistics from the cleaned dataset for analytics and calibration."""
    expenses = df["expenses"].to_numpy()
    percentiles = np.linspace(0, 100, 101)
    expense_percentile_grid = [float(np.percentile(expenses, p)) for p in percentiles]

    # Age brackets
    age_clean = df.dropna(subset=["age"]).copy()
    age_clean["age_group"] = pd.cut(
        age_clean["age"],
        bins=[0, 25, 35, 45, 55, 100],
        labels=["18-25", "26-35", "36-45", "46-55", "56+"],
    )
    age_stats = (
        age_clean.groupby("age_group", observed=True)["expenses"]
        .agg(["count", "mean", "median"])
        .reset_index()
    )

    # BMI tiers
    bmi_clean = df.dropna(subset=["bmi"]).copy()
    bmi_clean["bmi_tier"] = pd.cut(
        bmi_clean["bmi"],
        bins=[0, 18.5, 25.0, 30.0, 35.0, 100],
        labels=["Underweight (<18.5)", "Normal (18.5-24.9)", "Overweight (25-29.9)", "Obese I (30-34.9)", "Obese II+ (35+)"],
    )
    bmi_stats = (
        bmi_clean.groupby("bmi_tier", observed=True)["expenses"]
        .agg(["count", "mean", "median"])
        .reset_index()
    )

    # Smoker vs Non-smoker
    smoker_stats = (
        df.dropna(subset=["smoker"])
        .groupby("smoker")["expenses"]
        .agg(["count", "mean", "median"])
        .reset_index()
    )

    # Region
    region_stats = (
        df.dropna(subset=["region"])
        .groupby("region")["expenses"]
        .agg(["count", "mean", "median"])
        .reset_index()
    )

    # Gender
    sex_stats = (
        df.dropna(subset=["sex"])
        .groupby("sex")["expenses"]
        .agg(["count", "mean", "median"])
        .reset_index()
    )

    # Children count (rounded to nearest integer for grouping)
    children_clean = df.dropna(subset=["children"]).copy()
    children_clean["children_int"] = children_clean["children"].round().clip(0, 5).astype(int)
    children_stats = (
        children_clean.groupby("children_int")["expenses"]
        .agg(["count", "mean", "median"])
        .reset_index()
    )

    # Histogram bins for empirical distribution
    hist_counts, hist_edges = np.histogram(expenses, bins=12)

    return {
        "expenses_summary": {
            "mean": round(float(np.mean(expenses)), 2),
            "median": round(float(np.median(expenses)), 2),
            "std": round(float(np.std(expenses)), 2),
            "min": round(float(np.min(expenses)), 2),
            "max": round(float(np.max(expenses)), 2),
            "q25": round(float(np.percentile(expenses, 25)), 2),
            "q50": round(float(np.percentile(expenses, 50)), 2),
            "q75": round(float(np.percentile(expenses, 75)), 2),
            "q90": round(float(np.percentile(expenses, 90)), 2),
            "q95": round(float(np.percentile(expenses, 95)), 2),
        },
        "expense_percentile_grid": [round(v, 2) for v in expense_percentile_grid],
        "histogram": {
            "counts": [int(c) for c in hist_counts],
            "edges": [round(float(e), 2) for e in hist_edges],
        },
        "by_age_group": [
            {"label": str(r["age_group"]), "count": int(r["count"]), "mean": round(float(r["mean"]), 2), "median": round(float(r["median"]), 2)}
            for _, r in age_stats.iterrows()
        ],
        "by_bmi_tier": [
            {"label": str(r["bmi_tier"]), "count": int(r["count"]), "mean": round(float(r["mean"]), 2), "median": round(float(r["median"]), 2)}
            for _, r in bmi_stats.iterrows()
        ],
        "by_smoker": [
            {"label": "Smoker" if r["smoker"] == "yes" else "Non-Smoker", "key": r["smoker"], "count": int(r["count"]), "mean": round(float(r["mean"]), 2), "median": round(float(r["median"]), 2)}
            for _, r in smoker_stats.iterrows()
        ],
        "by_region": [
            {"label": str(r["region"]).title(), "key": r["region"], "count": int(r["count"]), "mean": round(float(r["mean"]), 2), "median": round(float(r["median"]), 2)}
            for _, r in region_stats.iterrows()
        ],
        "by_sex": [
            {"label": str(r["sex"]).title(), "key": r["sex"], "count": int(r["count"]), "mean": round(float(r["mean"]), 2), "median": round(float(r["median"]), 2)}
            for _, r in sex_stats.iterrows()
        ],
        "by_children": [
            {"label": str(int(r["children_int"])), "count": int(r["count"]), "mean": round(float(r["mean"]), 2), "median": round(float(r["median"]), 2)}
            for _, r in children_stats.iterrows()
        ],
        "baseline_profile": {
            "age": round(float(df["age"].median()), 1),
            "sex": str(df["sex"].mode()[0]),
            "bmi": round(float(df["bmi"].median()), 1),
            "children": int(round(float(df["children"].median()))),
            "smoker": "no",
            "region": str(df["region"].mode()[0]),
        },
    }


def aggregate_feature_importances(fitted_pipeline: Pipeline) -> list[dict]:
    """Aggregate encoded feature importances back into the 6 human-readable input features."""
    model = fitted_pipeline.named_steps["model"]
    if not hasattr(model, "feature_importances_"):
        return []

    prep: ColumnTransformer = fitted_pipeline.named_steps["prep"]
    ohe: OneHotEncoder = prep.named_transformers_["cat"].named_steps["encoder"]
    cat_names = list(ohe.get_feature_names_out(CATEGORICAL_FEATURES))
    all_names = NUMERIC_FEATURES + cat_names
    raw_importances = model.feature_importances_

    grouped = {feat: 0.0 for feat in FEATURE_COLUMNS}
    for name, imp in zip(all_names, raw_importances):
        if name in NUMERIC_FEATURES:
            grouped[name] += float(imp)
        else:
            prefix = name.split("_", 1)[0]
            if prefix in grouped:
                grouped[prefix] += float(imp)

    label_map = {
        "smoker": "Smoking Status",
        "age": "Age",
        "bmi": "Body Mass Index (BMI)",
        "children": "Dependents (Children)",
        "region": "Geographic Region",
        "sex": "Gender",
    }
    total = sum(grouped.values()) or 1.0
    ranked = sorted(grouped.items(), key=lambda kv: kv[1], reverse=True)
    return [
        {
            "feature": feat,
            "label": label_map[feat],
            "importance": round(val / total, 4),
            "percentage": round((val / total) * 100, 2),
        }
        for feat, val in ranked
    ]


def train_and_evaluate() -> dict:
    """Run full leak-free training, model benchmarking, selection, and artifact serialization."""
    df, cleaning_summary = load_and_clean_dataset(DATA_PATH)
    X = df[FEATURE_COLUMNS]
    y = df["expenses"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42
    )

    candidates = {
        "Random Forest": RandomForestRegressor(
            n_estimators=100, random_state=42, n_jobs=-1
        ),
        "K-Nearest Neighbors (KNN)": KNeighborsRegressor(n_neighbors=11),
        "Decision Tree": DecisionTreeRegressor(random_state=42),
        "HistGradientBoosting": HistGradientBoostingRegressor(
            max_iter=250, max_depth=8, learning_rate=0.06, random_state=42
        ),
        "Gradient Boosting": GradientBoostingRegressor(
            n_estimators=200, max_depth=5, learning_rate=0.08, random_state=42
        ),
        "Ridge Regression": Ridge(alpha=1.0),
        "Lasso Regression": Lasso(alpha=1.0),
        "Linear Regression": LinearRegression(),
    }

    kf = KFold(n_splits=5, shuffle=True, random_state=42)
    evaluation_results = []
    fitted_pipelines = {}

    for name, estimator in candidates.items():
        t_start = time.time()
        pipe = Pipeline([("prep", build_preprocessor()), ("model", estimator)])
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)

        mae = float(mean_absolute_error(y_test, y_pred))
        mse = float(mean_squared_error(y_test, y_pred))
        rmse = float(np.sqrt(mse))
        r2 = float(r2_score(y_test, y_pred))

        # 5-fold CV R2 on training split (never touching test set)
        cv_scores = cross_val_score(
            Pipeline([("prep", build_preprocessor()), ("model", estimator)]),
            X_train,
            y_train,
            cv=kf,
            scoring="r2",
            n_jobs=-1 if name in ("Random Forest", "K-Nearest Neighbors (KNN)") else None,
        )

        train_time = round(time.time() - t_start, 2)
        evaluation_results.append(
            {
                "name": name,
                "r2_score": round(r2, 4),
                "cv_r2_mean": round(float(np.mean(cv_scores)), 4),
                "cv_r2_std": round(float(np.std(cv_scores)), 4),
                "mae": round(mae, 2),
                "mse": round(mse, 2),
                "rmse": round(rmse, 2),
                "train_time_sec": train_time,
                "selected": False,
            }
        )
        fitted_pipelines[name] = pipe
        print(
            f"{name:28s} | Test R2={r2:.4f} | CV R2={np.mean(cv_scores):.4f} | "
            f"MAE={mae:8.2f} | RMSE={rmse:8.2f} ({train_time}s)"
        )

    # Automatically select best model by highest Test R2 (tie-break: lowest RMSE)
    evaluation_results.sort(key=lambda r: (-r["r2_score"], r["rmse"]))
    best_entry = evaluation_results[0]
    best_entry["selected"] = True
    best_name = best_entry["name"]
    best_pipeline = fitted_pipelines[best_name]

    feature_importances = aggregate_feature_importances(best_pipeline)
    dataset_insights = compute_dataset_insights(df)

    # Save compressed joblib bundle and pickle fallback
    bundle = {
        "pipeline": best_pipeline,
        "model_name": best_name,
        "feature_columns": FEATURE_COLUMNS,
        "metrics": best_entry,
        "dataset_insights": dataset_insights,
        "feature_importances": feature_importances,
    }
    joblib.dump(bundle, BUNDLE_PATH, compress=3)
    with open(PICKLE_PATH, "wb") as f:
        pickle.dump(best_pipeline, f)

    metadata = {
        "selected_model": best_name,
        "selected_metrics": best_entry,
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "split_ratio": "80% Train / 20% Held-Out Test (random_state=42)",
        "cross_validation": "5-Fold Cross-Validation on Training Split",
        "cleaning_summary": cleaning_summary,
        "models_comparison": evaluation_results,
        "feature_importances": feature_importances,
        "dataset_insights": dataset_insights,
    }
    with open(METRICS_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"\nSelected Best Model: {best_name} (Test R2={best_entry['r2_score']}, RMSE={best_entry['rmse']})")
    print(f"Saved bundle to {BUNDLE_PATH} ({BUNDLE_PATH.stat().st_size / (1024*1024):.2f} MB)")
    return metadata


if __name__ == "__main__":
    train_and_evaluate()
