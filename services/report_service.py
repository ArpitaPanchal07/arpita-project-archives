"""Enterprise PDF prediction report generator using ReportLab with full Unicode INR support."""

from __future__ import annotations

from datetime import datetime
from io import BytesIO
from pathlib import Path
from typing import Any

from reportlab.graphics.shapes import Circle, Drawing, Polygon, Rect
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

CHARCOAL = colors.HexColor("#141514")
CHARCOAL_SOFT = colors.HexColor("#1D1F1D")
ORANGE = colors.HexColor("#D96B35")
ORANGE_DARK = colors.HexColor("#BF5622")
CHAMPAGNE = colors.HexColor("#E8DFCE")
CHAMPAGNE_WARM = colors.HexColor("#D8B98C")
IVORY = colors.HexColor("#F6F3EC")
IVORY_BRIGHT = colors.HexColor("#FAF8F3")
SLATE = colors.HexColor("#656760")
INK_DARK = colors.HexColor("#161716")
INK_BODY = colors.HexColor("#3D403C")
BORDER = colors.HexColor("#D4C5AA")


def _configure_fonts() -> tuple[str, str, str]:
    """Register a Unicode TrueType font supporting the ₹ glyph, or fall back cleanly to INR."""
    font_candidates = [
        ("InsurixSans", "InsurixSans-Bold", r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\segoeuib.ttf"),
        ("InsurixSans", "InsurixSans-Bold", r"C:\Windows\Fonts\arial.ttf", r"C:\Windows\Fonts\arialbd.ttf"),
        ("InsurixSans", "InsurixSans-Bold", r"C:\Windows\Fonts\calibri.ttf", r"C:\Windows\Fonts\calibrib.ttf"),
    ]
    for reg_name, bold_name, reg_path, bold_path in font_candidates:
        if Path(reg_path).exists() and Path(bold_path).exists():
            if reg_name not in pdfmetrics.getRegisteredFontNames():
                pdfmetrics.registerFont(TTFont(reg_name, reg_path))
            if bold_name not in pdfmetrics.getRegisteredFontNames():
                pdfmetrics.registerFont(TTFont(bold_name, bold_path))
            return reg_name, bold_name, "₹"
    return "Helvetica", "Helvetica-Bold", "INR"


def _build_emblem_drawing(size: float = 30) -> Drawing:
    """Vector Insurix isometric vault & central intelligence core logo for PDF headers."""
    d = Drawing(size, size)
    s = size / 40.0

    def pt(x: float, y: float) -> tuple[float, float]:
        return (x * s, (40.0 - y) * s)

    # Left Ivory Isometric Arm
    d.add(
        Polygon(
            [c for p in [pt(19, 4.6), pt(6.6, 11.7), pt(6.6, 26.3), pt(12.1, 23.1), pt(12.1, 15.1), pt(19, 11.1)] for c in p],
            fillColor=IVORY,
            strokeColor=None,
        )
    )
    # Right Champagne Isometric Arm
    d.add(
        Polygon(
            [c for p in [pt(21, 4.6), pt(33.4, 11.7), pt(33.4, 26.3), pt(27.9, 23.1), pt(27.9, 15.1), pt(21, 11.1)] for c in p],
            fillColor=CHAMPAGNE_WARM,
            strokeColor=None,
        )
    )
    # Bottom Burnt-Orange Isometric Vault Arm
    d.add(
        Polygon(
            [c for p in [pt(7.6, 28), pt(20, 35.2), pt(32.4, 28), pt(26.9, 24.8), pt(20, 28.8), pt(13.1, 24.8)] for c in p],
            fillColor=ORANGE,
            strokeColor=None,
        )
    )
    # Central Pillar & Ivory Node
    d.add(
        Rect(
            17.8 * s,
            (40.0 - 26.0) * s,
            4.4 * s,
            8.5 * s,
            rx=2.2 * s,
            ry=2.2 * s,
            fillColor=ORANGE,
            strokeColor=None,
        )
    )
    d.add(
        Circle(
            20.0 * s,
            (40.0 - 14.0) * s,
            2.2 * s,
            fillColor=IVORY,
            strokeColor=None,
        )
    )
    return d


def _resolve_report_id(report_id: int | str | None) -> str:
    if report_id is None or str(report_id).strip().upper() in ("", "CUSTOM", "LIVE"):
        return datetime.now().strftime("IX-%Y%m%d-%H%M%S")
    return str(report_id).strip()


def generate_prediction_pdf(record: dict[str, Any], report_id: int | str | None = None) -> bytes:
    """Render a cleanly spaced Insurix insurance premium estimation report as PDF bytes."""
    font_reg, font_bold, currency = _configure_fonts()
    resolved_id = _resolve_report_id(report_id)

    def fmt_money(val: float, prefix: str = "") -> str:
        text = f"{prefix}{currency} {val:,.2f}"
        return text

    def sanitize_rupee(text: str) -> str:
        return text.replace("₹", f"{currency} ") if currency != "₹" else text

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title="INSURIX Insurance Premium Estimation Report",
    )

    styles = getSampleStyleSheet()
    brand_title_style = ParagraphStyle(
        "IxBrandTitle",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=16,
        leading=20,
        textColor=IVORY_BRIGHT,
    )
    brand_tag_style = ParagraphStyle(
        "IxBrandTag",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=8.8,
        leading=12,
        textColor=CHAMPAGNE_WARM,
    )
    hdr_meta_style = ParagraphStyle(
        "IxHdrMeta",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=8.6,
        leading=13,
        textColor=IVORY,
        alignment=2,
    )
    kicker_style = ParagraphStyle(
        "IxKicker",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=7.8,
        leading=11,
        textColor=SLATE,
    )
    amount_style = ParagraphStyle(
        "IxAmount",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=21,
        leading=26,
        textColor=CHARCOAL,
    )
    monthly_style = ParagraphStyle(
        "IxMonthly",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=9.5,
        leading=14,
        textColor=ORANGE_DARK,
    )
    tier_title_style = ParagraphStyle(
        "IxTierTitle",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=12.5,
        leading=17,
        textColor=CHARCOAL,
    )
    section_heading = ParagraphStyle(
        "IxSection",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=11,
        leading=15,
        textColor=CHARCOAL,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "IxBody",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=9.2,
        leading=13.5,
        textColor=INK_BODY,
    )
    muted_style = ParagraphStyle(
        "IxMuted",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=8.3,
        leading=12,
        textColor=SLATE,
    )

    story = []

    analysis = record.get("analysis") or record
    disp = analysis.get("display_input", {})
    inp = analysis.get("input", record)
    applicant_name = str(
        disp.get("full_name")
        or inp.get("full_name")
        or record.get("full_name")
        or "Valued Applicant"
    ).strip()

    created_raw = record.get("created_at") or datetime.now().strftime("%Y-%m-%d %H:%M UTC")
    created_fmt = str(created_raw)[:16].replace("T", " ")

    # Clean Top Header Banner (Logo + Brand + Applicant & Report Meta)
    brand_stack = Table(
        [
            [_build_emblem_drawing(28), Paragraph("INSURIX", brand_title_style)],
            ["", Paragraph("Insurance, Made More Intelligent.", brand_tag_style)],
        ],
        colWidths=[11 * mm, 88 * mm],
    )
    brand_stack.setStyle(
        TableStyle(
            [
                ("SPAN", (0, 0), (0, 1)),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
            ]
        )
    )

    header_table = Table(
        [
            [
                brand_stack,
                Paragraph(
                    f"<b>Applicant:</b> {applicant_name}<br/>"
                    f"<b>Report ID:</b> #{resolved_id}<br/>"
                    f"<b>Generated:</b> {created_fmt} UTC",
                    hdr_meta_style,
                ),
            ]
        ],
        colWidths=[104 * mm, 74 * mm],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), CHARCOAL),
                ("LINEBELOW", (0, 0), (-1, -1), 2.0, ORANGE),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, -1), 12),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
            ]
        )
    )
    story.append(header_table)
    story.append(Spacer(1, 10))

    # Non-Overlapping Summary Highlight Card (Separate Paragraph rows for clean vertical spacing)
    pred_val = float(analysis.get("predicted_premium", record.get("predicted_premium", 0)))
    monthly_val = pred_val / 12.0
    r_low = float(analysis.get("range_low", record.get("range_low", 0)))
    r_high = float(analysis.get("range_high", record.get("range_high", 0)))
    pct = float(analysis.get("dataset_percentile", record.get("dataset_percentile", 0)))
    tier = analysis.get("risk_tier", record.get("risk_tier", "Standard Cost Tier"))

    left_summary = Table(
        [
            [Paragraph("ESTIMATED ANNUAL PREMIUM", kicker_style)],
            [Paragraph(fmt_money(pred_val), amount_style)],
            [Paragraph(f"Monthly Equivalent: {fmt_money(monthly_val)} / mo", monthly_style)],
        ],
        colWidths=[80 * mm],
    )
    left_summary.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]
        )
    )

    right_summary = Table(
        [
            [Paragraph("ESTIMATE RANGE & COST TIER", kicker_style)],
            [Paragraph(f"<b>{tier}</b>", tier_title_style)],
            [Paragraph(f"Estimated Cost Range: {fmt_money(r_low)} – {fmt_money(r_high)}", body_style)],
            [Paragraph(f"Benchmark Position: {pct:.1f}th percentile", body_style)],
        ],
        colWidths=[82 * mm],
    )
    right_summary.setStyle(
        TableStyle(
            [
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 2),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
            ]
        )
    )

    summary_table = Table([[left_summary, right_summary]], colWidths=[88 * mm, 90 * mm])
    summary_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), IVORY),
                ("BOX", (0, 0), (-1, -1), 0.9, ORANGE),
                ("LINEAFTER", (0, 0), (0, -1), 0.6, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, -1), 11),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 11),
            ]
        )
    )
    story.append(summary_table)

    # 1. Applicant Profile Summary (Includes Full Name)
    story.append(Paragraph("1. Applicant Profile Summary", section_heading))
    profile_rows = [
        ["Parameter", "Submitted Value", "Parameter", "Submitted Value"],
        [
            "Applicant Name",
            applicant_name,
            "Age",
            f"{disp.get('age', inp.get('age'))} years",
        ],
        [
            "Gender",
            str(disp.get("gender", str(inp.get("sex", "")).title())),
            "BMI",
            f"{disp.get('bmi', inp.get('bmi'))} kg/m² ({disp.get('bmi_category', '')})",
        ],
        [
            "Smoking Status",
            str(disp.get("smoker", "Smoker" if inp.get("smoker") == "yes" else "Non-Smoker")),
            "Dependents / Region",
            f"{disp.get('children', inp.get('children'))} · {disp.get('region', str(inp.get('region', '')).title())}",
        ],
    ]
    profile_table = Table(profile_rows, colWidths=[35 * mm, 54 * mm, 37 * mm, 52 * mm])
    profile_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), CHARCOAL),
                ("TEXTCOLOR", (0, 0), (-1, 0), IVORY_BRIGHT),
                ("FONTNAME", (0, 0), (-1, 0), font_bold),
                ("FONTNAME", (0, 1), (-1, -1), font_reg),
                ("FONTSIZE", (0, 0), (-1, -1), 8.8),
                ("LEADING", (0, 0), (-1, -1), 12),
                ("BACKGROUND", (0, 1), (0, -1), IVORY),
                ("BACKGROUND", (2, 1), (2, -1), IVORY),
                ("FONTNAME", (0, 1), (0, -1), font_bold),
                ("FONTNAME", (2, 1), (2, -1), font_bold),
                ("TEXTCOLOR", (0, 1), (-1, -1), INK_DARK),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(profile_table)

    # 2. How Each Factor Affects Your Estimate
    impacts = analysis.get("factor_impacts", [])
    if impacts:
        story.append(Paragraph("2. How Each Factor Affects Your Estimate", section_heading))
        ref = analysis.get("reference_baseline", {})
        story.append(
            Paragraph(
                f"Shows how each input increases (+) or lowers (-) your annual estimate compared to a typical "
                f"healthy benchmark profile (Age {ref.get('age', 40)}, BMI {ref.get('bmi', 23.5)}, Non-Smoker, {ref.get('children', 1)} dependent).",
                muted_style,
            )
        )
        story.append(Spacer(1, 5))
        factor_rows = [["Factor", "Your Input", "Typical Benchmark", "Impact on Estimate"]]
        for item in impacts:
            sign = "+" if item["delta"] >= 0 else "-"
            factor_rows.append(
                [
                    item["label"],
                    str(item["user_value"]),
                    str(item["baseline_value"]),
                    fmt_money(abs(float(item["delta"])), prefix=sign),
                ]
            )
        factor_table = Table(factor_rows, colWidths=[56 * mm, 40 * mm, 40 * mm, 42 * mm])
        factor_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), CHARCOAL),
                    ("TEXTCOLOR", (0, 0), (-1, 0), IVORY_BRIGHT),
                    ("FONTNAME", (0, 0), (-1, 0), font_bold),
                    ("FONTNAME", (0, 1), (-1, -1), font_reg),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.8),
                    ("LEADING", (0, 0), (-1, -1), 12),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, IVORY]),
                    ("TEXTCOLOR", (0, 1), (-1, -1), INK_DARK),
                    ("ALIGN", (3, 1), (3, -1), "RIGHT"),
                    ("FONTNAME", (3, 1), (3, -1), font_bold),
                    ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 8),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(factor_table)

    # 3. Personalized Cost Insights
    insights = analysis.get("insights", [])
    if insights:
        story.append(Paragraph("3. Personalized Cost Insights", section_heading))
        for ins in insights:
            detail_clean = sanitize_rupee(str(ins["detail"]))
            story.append(
                Paragraph(f"• <b>{ins['title']}:</b> {detail_clean}", body_style)
            )
            story.append(Spacer(1, 4))

    # Disclosure Footer Box
    story.append(Spacer(1, 10))
    disclaimer = Table(
        [
            [
                Paragraph(
                    "<b>Important Disclosure:</b> This report was generated by <b>INSURIX</b> using historical "
                    "medical insurance expense records (33,174 benchmark policies). It provides an informational "
                    "cost estimate for planning purposes only and does not constitute an official insurance "
                    "quotation, underwriting decision, or binding policy contract.",
                    muted_style,
                )
            ]
        ],
        colWidths=[178 * mm],
    )
    disclaimer.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), IVORY),
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    story.append(disclaimer)

    doc.build(story)
    return buffer.getvalue()


def generate_comparison_pdf(
    scenarios: list[dict[str, Any]],
    mode: str = "profiles",
    report_id: str | None = None,
) -> bytes:
    """Render a clear side-by-side comparison PDF report for 2 to 4 applicant profiles."""
    font_reg, font_bold, currency = _configure_fonts()
    resolved_id = _resolve_report_id(report_id)

    def fmt_money(val: float, prefix: str = "") -> str:
        return f"{prefix}{currency} {val:,.2f}"

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title="INSURIX Side-by-Side Premium Comparison Report",
    )

    styles = getSampleStyleSheet()
    brand_title_style = ParagraphStyle(
        "IxCmpTitle",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=16,
        leading=20,
        textColor=IVORY_BRIGHT,
    )
    brand_tag_style = ParagraphStyle(
        "IxCmpTag",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=8.8,
        leading=12,
        textColor=CHAMPAGNE_WARM,
    )
    hdr_meta_style = ParagraphStyle(
        "IxCmpMeta",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=8.5,
        leading=13,
        textColor=IVORY,
        alignment=2,
    )
    kicker_style = ParagraphStyle(
        "IxCmpKicker",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=7.8,
        leading=11,
        textColor=SLATE,
    )
    section_heading = ParagraphStyle(
        "IxCmpSection",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=11,
        leading=15,
        textColor=CHARCOAL,
        spaceBefore=12,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "IxCmpBody",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=9.1,
        leading=13.5,
        textColor=INK_BODY,
    )
    headline_style = ParagraphStyle(
        "IxCmpHeadline",
        parent=styles["Normal"],
        fontName=font_bold,
        fontSize=12.5,
        leading=17,
        textColor=CHARCOAL,
    )
    muted_style = ParagraphStyle(
        "IxCmpMuted",
        parent=styles["Normal"],
        fontName=font_reg,
        fontSize=8.3,
        leading=12,
        textColor=SLATE,
    )

    story = []
    mode_label = (
        "Benchmark Comparison (vs. Standard Profile)"
        if mode == "benchmark"
        else "Side-by-Side Profile Comparison"
    )
    created_fmt = datetime.now().strftime("%Y-%m-%d %H:%M UTC")
    names_list = " vs. ".join(str(s.get("label", "Profile")) for s in scenarios)

    brand_stack = Table(
        [
            [_build_emblem_drawing(28), Paragraph("INSURIX", brand_title_style)],
            ["", Paragraph("Insurance, Made More Intelligent.", brand_tag_style)],
        ],
        colWidths=[11 * mm, 88 * mm],
    )
    brand_stack.setStyle(
        TableStyle(
            [
                ("SPAN", (0, 0), (0, 1)),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
            ]
        )
    )

    header_table = Table(
        [
            [
                brand_stack,
                Paragraph(
                    f"<b>{mode_label}</b><br/>"
                    f"<b>Report ID:</b> #{resolved_id}<br/>"
                    f"<b>Generated:</b> {created_fmt}",
                    hdr_meta_style,
                ),
            ]
        ],
        colWidths=[102 * mm, 78 * mm],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), CHARCOAL),
                ("LINEBELOW", (0, 0), (-1, -1), 2.0, ORANGE),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, -1), 12),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
            ]
        )
    )
    story.append(header_table)
    story.append(Spacer(1, 10))

    # Executive Summary Banner
    sorted_sc = sorted(scenarios, key=lambda x: float(x["predicted_premium"]))
    lowest = sorted_sc[0]
    highest = sorted_sc[-1]
    spread = float(highest["predicted_premium"]) - float(lowest["predicted_premium"])
    pct_diff = (
        (spread / float(lowest["predicted_premium"])) * 100.0
        if float(lowest["predicted_premium"]) > 0
        else 0.0
    )

    if spread < 1.0:
        summary_msg = f"All compared profiles ({names_list}) have identical estimated annual premiums of {fmt_money(float(lowest['predicted_premium']))}."
    else:
        summary_msg = (
            f"<b>{lowest['label']}</b> has the lowest estimated annual premium at <b>{fmt_money(float(lowest['predicted_premium']))}</b> "
            f"({fmt_money(float(lowest['monthly_equivalent']))}/mo), whereas <b>{highest['label']}</b> is highest at "
            f"<b>{fmt_money(float(highest['predicted_premium']))}</b> — a difference of <b>{fmt_money(spread)}/year</b> (+{pct_diff:.1f}%)."
        )

    summary_box = Table(
        [
            [Paragraph(f"COMPARISON SUMMARY — {names_list.upper()}", kicker_style)],
            [Paragraph(f"Lowest Cost: {lowest['label']} ({fmt_money(float(lowest['predicted_premium']))}/yr)", headline_style)],
            [Paragraph(summary_msg, body_style)],
        ],
        colWidths=[180 * mm],
    )
    summary_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), IVORY),
                ("BOX", (0, 0), (-1, -1), 0.9, ORANGE),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(summary_box)

    # 1. Side-by-Side Profile & Estimate Table (Profiles as columns!)
    story.append(Paragraph("1. Side-by-Side Profile & Premium Breakdown", section_heading))
    col_count = len(scenarios)
    first_col_w = 42 * mm
    val_col_w = (180 * mm - first_col_w) / col_count

    headers = ["Attribute"] + [str(s["label"]) for s in scenarios]
    rows = [
        headers,
        ["Annual Estimate"] + [fmt_money(float(s["predicted_premium"])) for s in scenarios],
        ["Monthly Equivalent"] + [fmt_money(float(s["monthly_equivalent"])) for s in scenarios],
        ["Estimated Range"] + [f"{fmt_money(float(s['range_low']))} – {fmt_money(float(s['range_high']))}" for s in scenarios],
        ["Cost Tier"] + [str(s["risk_tier"]) for s in scenarios],
        [
            f"Diff vs. {scenarios[0]['label']}",
            "Reference",
        ]
        + [
            f"{'+' if float(s['delta_vs_first']) >= 0 else '-'}{fmt_money(abs(float(s['delta_vs_first'])))} ({'+' if float(s['delta_pct_vs_first']) >= 0 else ''}{s['delta_pct_vs_first']}%)"
            for s in scenarios[1:]
        ],
        ["Age"] + [f"{s['display_input']['age']} years" for s in scenarios],
        ["Gender"] + [str(s["display_input"]["gender"]) for s in scenarios],
        ["BMI"] + [f"{s['display_input']['bmi']} ({s['display_input']['bmi_category']})" for s in scenarios],
        ["Smoking Status"] + [str(s["display_input"]["smoker"]) for s in scenarios],
        ["Dependents"] + [str(s["display_input"]["children"]) for s in scenarios],
        ["Region"] + [str(s["display_input"]["region"]) for s in scenarios],
    ]

    matrix_table = Table(rows, colWidths=[first_col_w] + [val_col_w] * col_count)
    matrix_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), CHARCOAL),
                ("TEXTCOLOR", (0, 0), (-1, 0), IVORY_BRIGHT),
                ("FONTNAME", (0, 0), (-1, 0), font_bold),
                ("FONTNAME", (0, 1), (-1, -1), font_reg),
                ("FONTNAME", (0, 1), (0, -1), font_bold),
                ("FONTNAME", (1, 1), (-1, 1), font_bold),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("LEADING", (0, 0), (-1, -1), 11.5),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, IVORY]),
                ("BACKGROUND", (0, 1), (-1, 1), CHAMPAGNE),
                ("TEXTCOLOR", (0, 1), (-1, -1), INK_DARK),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(matrix_table)

    # 2. Key Drivers Explaining the Difference
    story.append(Paragraph("2. Key Differences Across Compared Profiles", section_heading))
    diff_notes: list[str] = []
    if len(scenarios) >= 2:
        smokers = [s["label"] for s in scenarios if s["input"]["smoker"] == "yes"]
        non_smokers = [s["label"] for s in scenarios if s["input"]["smoker"] == "no"]
        if smokers and non_smokers:
            diff_notes.append(
                f"<b>Smoking Status Impact:</b> {', '.join(smokers)} includes smoking status, which is the largest upward cost driver compared to {', '.join(non_smokers)}."
            )
        bmis = [(s["label"], float(s["input"]["bmi"])) for s in scenarios]
        max_bmi = max(bmis, key=lambda x: x[1])
        min_bmi = min(bmis, key=lambda x: x[1])
        if max_bmi[1] - min_bmi[1] >= 2.0:
            diff_notes.append(
                f"<b>BMI Spread:</b> BMI ranges from {min_bmi[1]} ({min_bmi[0]}) to {max_bmi[1]} ({max_bmi[0]}), contributing to higher healthcare cost tiering."
            )
        ages = [(s["label"], int(s["input"]["age"])) for s in scenarios]
        max_age = max(ages, key=lambda x: x[1])
        min_age = min(ages, key=lambda x: x[1])
        if max_age[1] - min_age[1] >= 5:
            diff_notes.append(
                f"<b>Age Gap:</b> {max_age[0]} (age {max_age[1]}) vs. {min_age[0]} (age {min_age[1]}) accounts for age-related premium progression."
            )
    if not diff_notes:
        diff_notes.append(
            "All compared profiles share closely aligned demographic and lifestyle inputs, resulting in minimal estimated annual cost variance."
        )

    for note in diff_notes:
        story.append(Paragraph(f"• {note}", body_style))
        story.append(Spacer(1, 4))

    story.append(Spacer(1, 8))
    disclaimer = Table(
        [
            [
                Paragraph(
                    "<b>Important Disclosure:</b> This comparison report was generated by <b>INSURIX</b> using historical "
                    "medical insurance expense records (33,174 benchmark policies). Estimates are informational projections "
                    "for planning purposes only and do not constitute official insurance quotations.",
                    muted_style,
                )
            ]
        ],
        colWidths=[180 * mm],
    )
    disclaimer.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), IVORY),
                ("BOX", (0, 0), (-1, -1), 0.6, BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    story.append(disclaimer)

    doc.build(story)
    return buffer.getvalue()
