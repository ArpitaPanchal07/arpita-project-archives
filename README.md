# Insurix

**Insurance, Made More Intelligent.**

Insurix is a web-based insurance premium estimation platform built with Flask and scikit-learn. It helps users estimate annual health insurance expenses from personal and lifestyle attributes, inspect what drives their estimated cost, compare hypothetical profiles side by side, and export structured PDF summaries.

---

## About Insurix

Health insurance pricing often feels opaque to policyholders. Insurix focuses on making premium estimation approachable and transparent without exposing unnecessary technical complexity to everyday users.

Instead of asking customers to choose between machine learning algorithms, the application automatically routes every estimate through the highest-performing model validated during offline benchmarking. Technical model evaluations, cross-validation results, and preprocessing details are kept separate in a dedicated Methodology section for reviewers and evaluators.

---

## Key Features

- **Unified Premium Calculator**: Estimate annual and monthly health insurance expenses from six inputs—age, gender, BMI, smoking status, covered dependents, and geographic region—with strict client and server validation.
- **Built-In BMI Helper**: Optional height (cm) and weight (kg) calculator inside the form for users who do not know their BMI offhand.
- **Cost Driver Attribution**: Breaks down each prediction against a standard reference profile to show how smoking status, BMI, age, dependents, and region contribute to the estimated cost.
- **Estimated Cost Range & Tier**: Reports a 10th–90th percentile estimate range derived from the ensemble alongside the profile's benchmark percentile and cost tier.
- **Side-by-Side Scenario Comparison**: Evaluate two to four hypothetical applicant profiles simultaneously to compare annual premiums and percentage differences before making lifestyle or coverage decisions.
- **Analytics & Estimate History**: Stores user-calculated estimates in a local SQLite database (`predictions.db`) with trend charts, tier breakdowns, record deletion, and empirical cost charts from the cleaned dataset.
- **PDF Estimate Reports**: Generates formatted, downloadable A4 PDF reports containing applicant inputs, estimated costs, cost drivers, insights, and standard disclosures.
- **Methodology & Model Benchmarks**: Dedicated technical evaluation page documenting dataset hygiene, eight benchmarked regression models (`R²`, `MAE`, `RMSE`, `MSE`, and 5-fold CV), and feature importances.

---

## Application Screenshots

### Overview
![Insurix Overview](docs/screenshots/overview.png)

### Premium Calculator & Cost Breakdown
![Insurix Premium Calculator](docs/screenshots/calculator.png)

### Analytics & Benchmark Cost Patterns
![Insurix Analytics Dashboard](docs/screenshots/analytics.png)

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Python, Flask, SQLite (`sqlite3`) |
| **Machine Learning** | scikit-learn, pandas, NumPy, joblib |
| **PDF Generation** | ReportLab |
| **Frontend** | HTML5 (Jinja2), CSS3, Vanilla JavaScript |
| **Charts & Icons** | Chart.js 4, Lucide Icons |

---

## How the Application Works

1. **Offline Training & Model Selection (`model_building.py`)**:
   - Loads `insurance_35000.csv` (`35,000` raw records), removes rows with missing target expenses, exact duplicates, and negative noise outliers (`33,174` cleaned records remaining).
   - Splits the cleaned data into an 80% training set (`26,539` rows) and a 20% held-out test set (`6,635` rows) before fitting any transformers.
   - Evaluates eight regression algorithms inside a unified `ColumnTransformer` + `Pipeline` (median/mode imputation, `StandardScaler` for numeric features, and `OneHotEncoder` for categorical features).
   - Automatically selects the top-performing model (`Random Forest`, Test `R² = 0.9805`, `MAE = ₹ 583.93`, `RMSE = ₹ 1,757.71`) and saves the serialized pipeline (`model_bundle.joblib`, `model.pkl`) and benchmark metrics (`model_metrics.json`).
2. **Live Estimation & Persistence (`services/prediction_service.py`, `services/db_service.py`)**:
   - Validates incoming inputs, runs inference through the serialized pipeline, computes the 10th–90th percentile inter-tree estimate range, ranks the result against dataset expense percentiles, and calculates single-feature counterfactual impacts.
   - Logs estimates from `/calculator` into `predictions.db` for review on `/dashboard` and generates downloadable PDFs via `services/report_service.py`.

---

## Project Structure

```text
InsuancePremium/
├── app.py                        # Flask application routes and JSON/PDF APIs
├── model_building.py             # Leak-free training, benchmarking, and bundle export
├── model_bundle.joblib           # Serialized best pipeline and dataset statistics
├── model.pkl                     # Pickled pipeline fallback
├── model_metrics.json            # Evaluated test metrics and dataset EDA summaries
├── insurance_35000.csv           # Historical medical insurance dataset
├── predictions.db                # Local SQLite database (created at runtime)
├── requirements.txt              # Python dependencies
├── services/
│   ├── __init__.py
│   ├── prediction_service.py     # Input validation, inference, and counterfactual insights
│   ├── db_service.py             # SQLite persistence and dashboard aggregation
│   └── report_service.py         # ReportLab PDF report builder
├── static/
│   ├── css/
│   │   └── app.css               # Insurix design system and responsive layout styles
│   └── js/
│       └── app.js                # Shared UI helpers, chart palette, and animations
├── templates/
│   ├── base.html                 # Shared navigation shell, logo, and footer
│   ├── landing.html              # Platform overview page
│   ├── calculator.html           # Interactive premium calculator
│   ├── compare.html              # Side-by-side scenario comparison page
│   ├── dashboard.html            # Estimate history and dataset analytics
│   └── methodology.html          # Technical ML benchmarks and pipeline details
├── docs/
│   └── screenshots/              # Application screenshots for documentation
└── tests/
    └── test_platform.py          # Automated route, API, validation, DB, and PDF tests
```

---

## Installation and Setup

### Prerequisites

- Python 3.10 or higher

### Setup Steps

1. Clone or open the project directory:
   ```bash
   cd InsuancePremium
   ```

2. Create and activate a virtual environment:
   ```powershell
   # Windows PowerShell
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```
   ```bash
   # macOS / Linux
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. Install the required packages:
   ```bash
   pip install -r requirements.txt
   ```

---

## Environment Variables Configuration

The application runs locally with zero external API keys or cloud credentials required.

If you customize Flask runtime behavior via a `.env` file or shell environment, only standard Flask variables apply:

```env
FLASK_APP=app.py
FLASK_DEBUG=0
```

Never commit real secrets or API keys if you extend the platform with external services.

---

## Running the Application

Start the Flask server:

```bash
python app.py
```

Open `http://127.0.0.1:5000` in your browser.

### Optional Commands

- **Run the automated test suite**:
  ```bash
  python tests/test_platform.py
  ```

- **Retrain and re-benchmark all models from `insurance_35000.csv`**:
  ```bash
  python model_building.py
  ```

---

## Future Improvements

- **AI Insurance Assistant**: Interactive conversational assistant to answer policy questions, explain coverage terminology, and guide users through profile inputs.
- **LLM Evaluation**: Structured evaluation harness to benchmark assistant response accuracy, safety, and grounding against verified platform outputs.
- **Additional Policy Features**: Support for plan tiers, deductibles, and multi-currency formatting if expanded datasets become available.

---

## Disclaimer

Insurix provides statistical insurance premium estimates derived from historical medical expense data (`insurance_35000.csv`). Outputs are intended strictly for informational, educational, and portfolio evaluation purposes and do not constitute an official insurance quotation, underwriting decision, or binding policy offer.
