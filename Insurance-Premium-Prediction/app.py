"""
Insurix — "Insurance, Made More Intelligent."
Enterprise Flask application serving the unified ML prediction engine,
scenario comparison API, SQLite prediction history, analytics dashboard,
PDF report generation, and technical model evaluation view.
"""

from __future__ import annotations

from flask import (
    Flask,
    Response,
    jsonify,
    render_template,
    request,
)

from services.db_service import (
    clear_predictions,
    delete_prediction,
    get_dashboard_stats,
    get_prediction,
    init_db,
    list_predictions,
    save_prediction,
)
from services.prediction_service import ValidationError, model_service
from services.report_service import generate_comparison_pdf, generate_prediction_pdf

app = Flask(__name__)
app.config["JSON_SORT_KEYS"] = False
app.config["TEMPLATES_AUTO_RELOAD"] = True


@app.errorhandler(404)
def not_found(_err):
    if request.path.startswith("/api/"):
        return jsonify({"success": False, "error": "Endpoint not found."}), 404
    metadata = model_service.get_metadata()
    return render_template("landing.html", active_page="home", metadata=metadata), 404


@app.route("/favicon.ico")
def favicon():
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">'
        '<rect width="40" height="40" rx="9" fill="#141514"/>'
        '<path d="M19 4.6L6.6 11.7V26.3L12.1 23.1V15.1L19 11.1V4.6Z" fill="#F6F3EC"/>'
        '<path d="M21 4.6L33.4 11.7V26.3L27.9 23.1V15.1L21 11.1V4.6Z" fill="#D8B98C"/>'
        '<path d="M7.6 28L20 35.2L32.4 28L26.9 24.8L20 28.8L13.1 24.8L7.6 28Z" fill="#D96B35"/>'
        '<rect x="17.8" y="17.5" width="4.4" height="8.5" rx="2.2" fill="#D96B35"/>'
        '<circle cx="20" cy="14" r="2.2" fill="#F6F3EC"/></svg>'
    )
    return Response(svg, mimetype="image/svg+xml")


# ---------------------------------------------------------------------------
# Page Routes
# ---------------------------------------------------------------------------


@app.route("/")
def landing():
    metadata = model_service.get_metadata()
    return render_template(
        "landing.html",
        active_page="home",
        metadata=metadata,
    )


@app.route("/calculator")
def calculator():
    metadata = model_service.get_metadata()
    prefill = {}
    loaded_result = None
    loaded_id = None

    pred_id = request.args.get("prediction_id", type=int)
    if pred_id:
        record = get_prediction(pred_id)
        if record and record.get("analysis"):
            loaded_result = record["analysis"]
            loaded_id = record["id"]
            prefill = loaded_result.get("input", {})
    else:
        for key in ("age", "sex", "bmi", "children", "smoker", "region"):
            val = request.args.get(key)
            if val is not None:
                prefill[key] = val

    return render_template(
        "calculator.html",
        active_page="calculator",
        metadata=metadata,
        prefill=prefill,
        result=loaded_result,
        prediction_id=loaded_id,
    )


@app.route("/compare")
def compare_page():
    metadata = model_service.get_metadata()
    return render_template(
        "compare.html",
        active_page="compare",
        metadata=metadata,
    )


@app.route("/dashboard")
def dashboard():
    metadata = model_service.get_metadata()
    stats = get_dashboard_stats()
    return render_template(
        "dashboard.html",
        active_page="dashboard",
        metadata=metadata,
        stats=stats,
    )


@app.route("/methodology")
def methodology():
    metadata = model_service.get_metadata()
    return render_template(
        "methodology.html",
        active_page="methodology",
        metadata=metadata,
    )


# ---------------------------------------------------------------------------
# Prediction & Analytics APIs
# ---------------------------------------------------------------------------


@app.route("/predict", methods=["POST"])
def predict_legacy_or_form():
    """Backwards-compatible prediction endpoint supporting both JSON and HTML form POST."""
    raw = request.get_json(silent=True) if request.is_json else request.form.to_dict()
    wants_json = request.is_json or "application/json" in request.headers.get("Accept", "")

    try:
        result = model_service.predict(raw or {})
        pred_id = save_prediction(result)
        if wants_json:
            return jsonify({"success": True, "prediction_id": pred_id, "result": result})

        metadata = model_service.get_metadata()
        return render_template(
            "calculator.html",
            active_page="calculator",
            metadata=metadata,
            prefill=result["input"],
            result=result,
            prediction_id=pred_id,
        )
    except ValidationError as exc:
        if wants_json:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": exc.message,
                        "field_errors": exc.field_errors,
                    }
                ),
                400,
            )
        metadata = model_service.get_metadata()
        return (
            render_template(
                "calculator.html",
                active_page="calculator",
                metadata=metadata,
                prefill=raw or {},
                error_message=exc.message,
                field_errors=exc.field_errors,
            ),
            400,
        )
    except Exception:
        if wants_json:
            return (
                jsonify({"success": False, "error": "Unable to process prediction request."}),
                500,
            )
        metadata = model_service.get_metadata()
        return (
            render_template(
                "calculator.html",
                active_page="calculator",
                metadata=metadata,
                prefill=raw or {},
                error_message="An unexpected error occurred while calculating the estimate.",
            ),
            500,
        )


@app.route("/api/predict", methods=["POST"])
def api_predict():
    """Primary JSON prediction endpoint for the Premium Calculator."""
    raw = request.get_json(silent=True) or {}
    try:
        result = model_service.predict(raw)
        pred_id = save_prediction(result)
        return jsonify({"success": True, "prediction_id": pred_id, "result": result})
    except ValidationError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "error": exc.message,
                    "field_errors": exc.field_errors,
                }
            ),
            400,
        )
    except Exception:
        return (
            jsonify({"success": False, "error": "Unable to generate premium estimate."}),
            500,
        )


def _evaluate_scenarios(scenarios: list) -> list[dict]:
    """Validate and predict 2 to 4 comparison profiles with delta calculations."""
    if not isinstance(scenarios, list) or len(scenarios) < 2 or len(scenarios) > 4:
        raise ValidationError("Please provide between 2 and 4 profiles to compare.")

    results = []
    for idx, sc in enumerate(scenarios):
        label = str(sc.get("label") or sc.get("full_name") or f"Profile {idx + 1}").strip()[:40]
        payload = dict(sc)
        if not payload.get("full_name"):
            payload["full_name"] = label
        try:
            res = model_service.predict(payload)
        except ValidationError as exc:
            raise ValidationError(f"{label}: {exc.message}", exc.field_errors) from exc
        res["label"] = label
        results.append(res)

    baseline_val = results[0]["predicted_premium"]
    for res in results:
        diff = round(res["predicted_premium"] - baseline_val, 2)
        pct = round((diff / baseline_val) * 100, 1) if baseline_val > 0 else 0.0
        res["delta_vs_first"] = diff
        res["delta_pct_vs_first"] = pct
    return results


@app.route("/api/compare", methods=["POST"])
def api_compare():
    """Evaluate 2 to 4 hypothetical profiles side-by-side without logging to history."""
    body = request.get_json(silent=True) or {}
    scenarios = body.get("scenarios", [])
    try:
        results = _evaluate_scenarios(scenarios)
    except ValidationError as exc:
        return (
            jsonify(
                {
                    "success": False,
                    "error": exc.message,
                    "field_errors": exc.field_errors,
                }
            ),
            400,
        )

    ordered = sorted(results, key=lambda r: r["predicted_premium"])
    lowest = ordered[0]
    highest = ordered[-1]
    spread = round(highest["predicted_premium"] - lowest["predicted_premium"], 2)
    spread_pct = (
        round((spread / lowest["predicted_premium"]) * 100, 1)
        if lowest["predicted_premium"] > 0
        else 0.0
    )

    return jsonify(
        {
            "success": True,
            "scenarios": results,
            "summary": {
                "lowest_label": lowest["label"],
                "lowest_premium": lowest["predicted_premium"],
                "highest_label": highest["label"],
                "highest_premium": highest["predicted_premium"],
                "spread_amount": spread,
                "spread_pct": spread_pct,
            },
        }
    )


@app.route("/api/compare/report", methods=["POST"])
def api_download_compare_report():
    """Generate a side-by-side comparison PDF report across 2 to 4 profiles."""
    body = request.get_json(silent=True) or {}
    scenarios = body.get("scenarios", [])
    mode = str(body.get("mode") or "profiles").strip().lower()
    try:
        results = _evaluate_scenarios(scenarios)
        pdf_bytes = generate_comparison_pdf(results, mode=mode)
        return Response(
            pdf_bytes,
            mimetype="application/pdf",
            headers={
                "Content-Disposition": 'attachment; filename="insurix-comparison-report.pdf"'
            },
        )
    except ValidationError as exc:
        return jsonify({"success": False, "error": exc.message}), 400


@app.route("/api/predictions", methods=["GET"])
def api_list_predictions():
    stats = get_dashboard_stats()
    records = list_predictions(limit=100)
    return jsonify({"success": True, "stats": stats, "predictions": records})


@app.route("/api/predictions/<int:pred_id>", methods=["DELETE"])
def api_delete_prediction(pred_id: int):
    removed = delete_prediction(pred_id)
    if not removed:
        return jsonify({"success": False, "error": "Record not found."}), 404
    return jsonify({"success": True, "stats": get_dashboard_stats()})


@app.route("/api/predictions/clear", methods=["POST"])
def api_clear_predictions():
    count = clear_predictions()
    return jsonify({"success": True, "removed": count, "stats": get_dashboard_stats()})


@app.route("/api/report/<int:pred_id>", methods=["GET"])
def api_download_report(pred_id: int):
    record = get_prediction(pred_id)
    if not record:
        return jsonify({"success": False, "error": "Prediction record not found."}), 404
    pdf_bytes = generate_prediction_pdf(record, report_id=pred_id)
    return Response(
        pdf_bytes,
        mimetype="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="insurix-estimate-{pred_id}.pdf"'
        },
    )


@app.route("/api/report", methods=["POST"])
def api_download_live_report():
    raw = request.get_json(silent=True) or {}
    try:
        result = model_service.predict(raw)
        pdf_bytes = generate_prediction_pdf(result)
        return Response(
            pdf_bytes,
            mimetype="application/pdf",
            headers={
                "Content-Disposition": 'attachment; filename="insurix-estimate-report.pdf"'
            },
        )
    except ValidationError as exc:
        return jsonify({"success": False, "error": exc.message}), 400


@app.route("/api/health", methods=["GET"])
def api_health():
    metadata = model_service.get_metadata()
    return jsonify(
        {
            "status": "ok",
            "selected_model": metadata.get("selected_model"),
            "metrics": metadata.get("selected_metrics"),
        }
    )


init_db()


if __name__ == "__main__":
    model_service._ensure_loaded()
    app.run(debug=False, host="127.0.0.1", port=5000)
