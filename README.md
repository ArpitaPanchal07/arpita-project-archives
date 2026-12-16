# Vericover — Insurance Premium Prediction Platform

An enterprise-grade machine learning web platform for health insurance premium estimation, factor-level explainability, scenario comparison, and model performance analytics.

## Architecture Overview

- **ML Pipeline (`model_building.py`)**: Leak-free `scikit-learn` `ColumnTransformer` + `Pipeline` trained on `insurance_35000.csv` (`33,174` cleaned records after removing missing targets, duplicates, and negative noise outliers). Evaluates 8 regression algorithms on an 80/20 held-out split and 5-fold cross-validation, automatically selecting the top-performing model (`Random Forest`, Test `R² = 0.9805`, `MAE = ₹ 583.93`, `RMSE = ₹ 1,757.71`).
- **Backend (`app.py`, `services/`)**:
  - `services/prediction_service.py`: Strict input validation, canonical feature normalization, Random Forest point inference, inter-tree 10th–90th percentile interval calculation, empirical dataset percentile ranking, and live counterfactual factor attribution.
  - `services/db_service.py`: Local SQLite persistence (`predictions.db`) for user-logged estimates and dashboard analytics.
  - `services/report_service.py`: Programmatic PDF estimation report generator using `reportlab`.
- **Frontend (`templates/`, `static/`)**: Multi-page responsive UI built with a Deep Navy (`#142B4A`), Midnight (`#0B1F36`), Teal (`#168C8C`), and Warm Off-White (`#F7F8F5`) design system and `Chart.js` visualizations.

## Pages & Endpoints

| Route | Purpose |
| :--- | :--- |
| `/` | Platform overview, key capabilities, workflow, and transparency disclosures |
| `/calculator` | Unified customer premium calculator (no algorithm selection) with factor attribution & PDF export |
| `/compare` | Side-by-side comparison of 2–4 hypothetical applicant profiles |
| `/dashboard` | Live SQLite prediction history ledger & empirical dataset EDA charts |
| `/methodology` | Technical benchmark comparison across all 8 models & pipeline hygiene details |
| `POST /api/predict` | JSON prediction endpoint with validation & SQLite logging |
| `POST /predict` | Backwards-compatible form/JSON prediction endpoint |
| `POST /api/compare` | Side-by-side scenario comparison API |
| `GET /api/report/<id>` | Downloadable PDF estimation report |

## Running Locally

```powershell
# 1. Activate or use the project virtual environment
.\.venv\Scripts\python.exe app.py
```

Then open `http://127.0.0.1:5000` in your browser.

To retrain and re-benchmark all models from `insurance_35000.csv`:

```powershell
.\.venv\Scripts\python.exe model_building.py
```

To run the automated test suite:

```powershell
.\.venv\Scripts\python.exe tests\test_platform.py
```
