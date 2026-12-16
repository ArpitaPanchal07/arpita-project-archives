"""Enterprise PDF prediction report generator using ReportLab."""

from __future__ import annotations

from datetime import datetime
from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

NAVY = colors.HexColor("#142B4A")
MIDNIGHT = colors.HexColor("#0B1F36")
TEAL = colors.HexColor("#168C8C")
SAGE = colors.HexColor("#E7F1ED")
OFF_WHITE = colors.HexColor("#F7F8F5")
SLATE = colors.HexColor("#64748B")
BORDER = colors.HexColor("#CBD5E1")


def generate_prediction_pdf(record: dict[str, Any], report_id: int | str = "LIVE") -> bytes:
    """Render an executive insurance premium estimation report as PDF bytes."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title="Vericover Insurance Premium Estimation Report",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "VTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=18,
        textColor=colors.white,
        spaceAfter=2,
    )
    subtitle_style = ParagraphStyle(
        "VSubtitle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        textColor=colors.HexColor("#CBD5E1"),
    )
    section_heading = ParagraphStyle(
        "VSection",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11.5,
        textColor=NAVY,
        spaceBefore=10,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "VBody",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#1E293B"),
    )
    muted_style = ParagraphStyle(
        "VMuted",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        leading=12,
        textColor=SLATE,
    )

    story = []

    created_raw = record.get("created_at") or datetime.now().strftime("%Y-%m-%d %H:%M UTC")
    header_table = Table(
        [
            [
                Paragraph("VERICOVER", title_style),
                Paragraph(
                    f"<b>Report ID:</b> #{report_id}<br/><b>Generated:</b> {str(created_raw)[:19].replace('T', ' ')}",
                    ParagraphStyle(
                        "HdrMeta",
                        parent=styles["Normal"],
                        fontName="Helvetica",
                        fontSize=8.5,
                        textColor=colors.white,
                        alignment=2,
                    ),
                ),
            ],
            [
                Paragraph("Actuarial Machine Learning Premium Estimation Report", subtitle_style),
                "",
            ],
        ],
        colWidths=[115 * mm, 59 * mm],
    )
    header_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), MIDNIGHT),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (-1, 0), 10),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 10),
                ("SPAN", (0, 1), (1, 1)),
            ]
        )
    )
    story.append(header_table)
    story.append(Spacer(1, 10))

    # Summary Highlight Box
    analysis = record.get("analysis") or record
    formatted_annual = analysis.get("formatted_premium") or f"₹ {float(record['predicted_premium']):,.2f}"
    monthly = analysis.get("formatted_monthly") or f"₹ {float(record['predicted_premium'])/12.0:,.2f}"
    r_low = float(analysis.get("range_low", record.get("range_low", 0)))
    r_high = float(analysis.get("range_high", record.get("range_high", 0)))
    pct = float(analysis.get("dataset_percentile", record.get("dataset_percentile", 0)))
    tier = analysis.get("risk_tier", record.get("risk_tier", "Standard Cost Tier"))
    model_name = analysis.get("model_name", record.get("model_name", "Random Forest"))

    summary_data = [
        [
            Paragraph(
                f"<font size='8' color='#64748B'>ESTIMATED ANNUAL PREMIUM</font><br/>"
                f"<font size='18' color='#142B4A'><b>{formatted_annual}</b></font><br/>"
                f"<font size='9' color='#168C8C'>Monthly Equivalent: {monthly} / mo</font>",
                body_style,
            ),
            Paragraph(
                f"<font size='8' color='#64748B'>MODEL INTERVAL & COST TIER</font><br/>"
                f"<font size='11' color='#142B4A'><b>{tier}</b></font><br/>"
                f"<font size='8.5' color='#334155'>Tree Ensemble Range (10th–90th pct): ₹ {r_low:,.2f} – ₹ {r_high:,.2f}</font><br/>"
                f"<font size='8.5' color='#334155'>Dataset Percentile: {pct:.1f}th percentile | Engine: {model_name}</font>",
                body_style,
            ),
        ]
    ]
    summary_table = Table(summary_data, colWidths=[82 * mm, 92 * mm])
    summary_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SAGE),
                ("BOX", (0, 0), (-1, -1), 0.75, TEAL),
                ("LINEAFTER", (0, 0), (0, -1), 0.5, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 10),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
            ]
        )
    )
    story.append(summary_table)

    # Applicant Profile Parameters
    story.append(Paragraph("1. Applicant Profile Summary", section_heading))
    disp = analysis.get("display_input", {})
    inp = analysis.get("input", record)
    profile_rows = [
        ["Parameter", "Submitted Value", "Parameter", "Submitted Value"],
        [
            "Age",
            f"{disp.get('age', inp.get('age'))} years",
            "Gender",
            str(disp.get("gender", str(inp.get("sex", "")).title())),
        ],
        [
            "BMI",
            f"{disp.get('bmi', inp.get('bmi'))} kg/m² ({disp.get('bmi_category', '')})",
            "Smoking Status",
            str(disp.get("smoker", "Smoker" if inp.get("smoker") == "yes" else "Non-Smoker")),
        ],
        [
            "Dependents",
            f"{disp.get('children', inp.get('children'))}",
            "Region",
            str(disp.get("region", str(inp.get("region", "")).title())),
        ],
    ]
    profile_table = Table(profile_rows, colWidths=[35 * mm, 52 * mm, 35 * mm, 52 * mm])
    profile_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.8),
                ("BACKGROUND", (0, 1), (0, -1), OFF_WHITE),
                ("BACKGROUND", (2, 1), (2, -1), OFF_WHITE),
                ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 1), (2, -1), "Helvetica-Bold"),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(profile_table)

    # Model-Driven Factor Attribution
    impacts = analysis.get("factor_impacts", [])
    if impacts:
        story.append(Paragraph("2. Model-Computed Factor Attribution (vs. Reference Baseline)", section_heading))
        ref = analysis.get("reference_baseline", {})
        story.append(
            Paragraph(
                f"Marginal sensitivity computed by perturbing each feature individually to the reference baseline "
                f"(Age {ref.get('age', 40)}, BMI {ref.get('bmi', 23.5)}, Non-Smoker, {ref.get('children', 1)} dependent).",
                muted_style,
            )
        )
        story.append(Spacer(1, 4))
        factor_rows = [["Input Factor", "Your Value", "Baseline", "Estimated Cost Impact"]]
        for item in impacts:
            sign = "+" if item["delta"] >= 0 else "-"
            factor_rows.append(
                [
                    item["label"],
                    str(item["user_value"]),
                    str(item["baseline_value"]),
                    f"{sign}₹ {abs(item['delta']):,.2f}",
                ]
            )
        factor_table = Table(factor_rows, colWidths=[56 * mm, 38 * mm, 38 * mm, 42 * mm])
        factor_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.8),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, OFF_WHITE]),
                    ("ALIGN", (3, 1), (3, -1), "RIGHT"),
                    ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
                    ("LEFTPADDING", (0, 0), (-1, -1), 7),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(factor_table)

    # Personalized Insights
    insights = analysis.get("insights", [])
    if insights:
        story.append(Paragraph("3. Personalized Actuarial Insights", section_heading))
        for ins in insights:
            story.append(
                Paragraph(f"• <b>{ins['title']}:</b> {ins['detail']}", body_style)
            )
            story.append(Spacer(1, 3))

    # Disclaimer
    story.append(Spacer(1, 8))
    disclaimer = Table(
        [
            [
                Paragraph(
                    "<b>Important Disclosure:</b> This report is generated by a supervised Machine Learning regression "
                    "model (Random Forest Regressor) trained on historical medical insurance expense data (n = 33,174 cleaned records). "
                    "It provides a statistical estimate for informational and analytical purposes only and does not constitute "
                    "an official insurance quotation, underwriting decision, or binding coverage offer.",
                    muted_style,
                )
            ]
        ],
        colWidths=[174 * mm],
    )
    disclaimer.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), OFF_WHITE),
                ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.append(disclaimer)

    doc.build(story)
    return buffer.getvalue()
