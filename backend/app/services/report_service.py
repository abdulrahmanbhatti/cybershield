"""PDF security report generation with ReportLab.

The report contains only summaries and the user's own records -- never
passwords, tokens, email contents or other secrets.
"""
import io

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (Paragraph, SimpleDocTemplate, Spacer, Table,
                                TableStyle)


def build_report_pdf(summary):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                            leftMargin=18 * mm, rightMargin=18 * mm,
                            topMargin=16 * mm, bottomMargin=16 * mm,
                            title="CyberShield Security Report",
                            author="CyberShield")
    styles = getSampleStyleSheet()
    story = [
        Paragraph("CyberShield Security Report", styles["Title"]),
        Paragraph(f"Generated: {summary['generated_at']}", styles["Normal"]),
        Spacer(1, 6 * mm),
    ]

    user = summary["user"]
    story.append(Paragraph("Account", styles["Heading2"]))
    story.append(_table([
        ["Name", user["full_name"]],
        ["Email", user["email"]],
        ["Role", user["role"]],
        ["Total checks", str(summary["total_checks"])],
    ]))
    story.append(Spacer(1, 5 * mm))

    url_summary = summary["url_summary"]
    story.append(Paragraph("URL Analyses", styles["Heading2"]))
    story.append(_table([
        ["Total URLs analysed", str(url_summary["total"])],
        ["Low risk", str(url_summary["low"])],
        ["Medium risk", str(url_summary["medium"])],
        ["High risk", str(url_summary["high"])],
    ]))
    story.append(Spacer(1, 5 * mm))

    story.append(Paragraph("Recent File Hashes (SHA-256)", styles["Heading2"]))
    rows = [["File", "Size (bytes)", "Hash"]]
    for record in summary["file_hashes"][:10]:
        rows.append([record["file_name"], str(record["file_size"]),
                     record["hash_value"][:32] + "..."])
    story.append(_table(rows if len(rows) > 1 else rows + [["No files hashed yet.", "", ""]]))
    story.append(Spacer(1, 5 * mm))

    story.append(Paragraph("Quiz Results", styles["Heading2"]))
    rows = [["Score", "Total", "Percentage", "Date"]]
    for result in summary["quiz_results"][:10]:
        rows.append([str(result["score"]), str(result["total"]),
                     f"{result['percentage']:.1f}%", result["created_at"] or ""])
    story.append(_table(rows if len(rows) > 1 else rows + [["No quiz attempts yet.", "", "", ""]]))
    story.append(Spacer(1, 5 * mm))

    story.append(Paragraph("Recent Activities", styles["Heading2"]))
    rows = [["Tool", "Activity", "Result", "Date"]]
    for activity in summary["recent_activities"][:15]:
        rows.append([activity["tool_name"], activity["activity_type"],
                     activity["result_summary"], activity["created_at"] or ""])
    story.append(_table(rows if len(rows) > 1 else rows + [["No activities yet.", "", "", ""]]))
    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph(
        "CyberShield is an educational tool. Heuristic results are guidance, "
        "not a guarantee that a link, file or email is safe.", styles["Italic"]))

    doc.build(story)
    buffer.seek(0)
    return buffer


def _table(rows):
    table = Table(rows, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f3a5f")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#b8c4d4")),
        ("FONTSIZE", (0, 0), (-1, -1), 8.5),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ]))
    return table
