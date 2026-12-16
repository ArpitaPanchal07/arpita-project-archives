"""
Vericover — Insurance Premium Prediction Platform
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
from services.report_service import generate_prediction_pdf

app = Flask(__name__)
app.config["JSON_SORT_KEYS"] = False


@app.errorhandler(404)
def not_found(_err):
    if request.path.startswith("/api/"):
        return jsonify({"success": False, "error": "Endpoint not found."}), 404
    metadata = model_service.get_metadata()
    return render_template("landing.html", active_page="home", metadata=metadata), 404


@app.route("/favicon.ico")
def favicon():
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 28">'
        '<rect width="28" height="28" rx="6" fill="#142B4A"/>'
        '<path d="M14 5.5L21 8.5V14.2C21 18.4 17.9 21.8 14 23C10.1 21.8 7 18.4 7 14.2V8.5L14 5.5Z" '
        'stroke="#168C8C" stroke-width="1.8" fill="#168C8C" fill-opacity="0.2"/>'
        '<path d="M11 14.2L13.1 16.3L17.3 11.8" stroke="#FFFFFF" stroke-width="1.8" '
        'stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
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


@app.route("/api/compare", methods=["POST"])
def api_compare():
    """Evaluate 2 to 4 hypothetical profiles side-by-side without logging to history."""
    body = request.get_json(silent=True) or {}
    scenarios = body.get("scenarios", [])
    if not isinstance(scenarios, list) or len(scenarios) < 2 or len(scenarios) > 4:
        return (
            jsonify(
                {
                    "success": False,
                    "error": "Please provide between 2 and 4 scenarios to compare.",
                }
            ),
            400,
        )

    results = []
    for idx, sc in enumerate(scenarios):
        label = str(sc.get("label") or f"Scenario {idx + 1}").strip()[:40]
        try:
            res = model_service.predict(sc)
            res["label"] = label
            results.append(res)
        except ValidationError as exc:
            return (
                jsonify(
                    {
                        "success": False,
                        "error": f"{label}: {exc.message}",
                        "scenario_index": idx,
                        "field_errors": exc.field_errors,
                    }
                ),
                400,
            )

    baseline_val = results[0]["predicted_premium"]
    for res in results:
        diff = round(res["predicted_premium"] - baseline_val, 2)
        pct = round((diff / baseline_val) * 100, 1) if baseline_val > 0 else 0.0
        res["delta_vs_first"] = diff
        res["delta_pct_vs_first"] = pct

    return jsonify({"success": True, "scenarios": results})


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
            "Content-Disposition": f'attachment; filename="vericover-estimate-{pred_id}.pdf"'
        },
    )


@app.route("/api/report", methods=["POST"])
def api_download_live_report():
    raw = request.get_json(silent=True) or {}
    try:
        result = model_service.predict(raw)
        pdf_bytes = generate_prediction_pdf(result, report_id="CUSTOM")
        return Response(
            pdf_bytes,
            mimetype="application/pdf",
            headers={
                "Content-Disposition": 'attachment; filename="vericover-estimate-report.pdf"'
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
