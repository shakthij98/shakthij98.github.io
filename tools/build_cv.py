"""Build the ATS-friendly CV (one column, plain text, standard headings) from data/profile.js.

  pip install reportlab
  python tools/build_cv.py                       -> cv/Shakthivelu_Janardhanan_CV.pdf (no private contact details)
  python tools/build_cv.py --private contact.json -> cv/private/... with e-mail and phone; never committed

contact.json: {"email": "...", "phone": "..."}
"""
import argparse, json, pathlib, sys
from xml.sax.saxutils import escape
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import HRFlowable, KeepTogether, Paragraph, SimpleDocTemplate, Spacer

ROOT = pathlib.Path(__file__).resolve().parent.parent
arg = argparse.ArgumentParser()
arg.add_argument("--private", help="JSON file with e-mail and phone")
arg = arg.parse_args()
P = json.loads((ROOT / "data/profile.js").read_text("utf-8").split("=", 1)[1].strip().rstrip(";"))

# Embedded fonts if available (Linux, or Arial on Windows), else the PDF standard font.
FONT, BOLD = "Helvetica", "Helvetica-Bold"
for reg, bold in [("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"),
                  ("C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/arialbd.ttf")]:
    if pathlib.Path(reg).exists():
        pdfmetrics.registerFont(TTFont("CV", reg)); pdfmetrics.registerFont(TTFont("CV-Bold", bold))
        FONT, BOLD = "CV", "CV-Bold"
        break
pdfmetrics.registerFontFamily(FONT, normal=FONT, bold=BOLD, italic=FONT, boldItalic=BOLD)

def style(name, **k): return ParagraphStyle(name, **{**dict(fontName=FONT, fontSize=9.6, leading=12.6, alignment=TA_LEFT, textColor="#111111"), **k})
body, name = style("b"), style("n", fontName=BOLD, fontSize=19, leading=23)
head = style("h", fontName=BOLD, fontSize=12, leading=15, spaceBefore=8)
job = style("j", fontName=BOLD, fontSize=10.2, leading=13)
item = style("i", leftIndent=10, bulletIndent=0, spaceAfter=1)
pub = style("p", spaceAfter=3)
link = lambda url, text: f'<a href="{escape(url, {chr(34): "&quot;"})}" color="#0b3f9e">{escape(text)}</a>'
short = lambda u: u.split("//")[1].removeprefix("www.").rstrip("/")

out = [Paragraph(P["name"], name), Paragraph(escape(P["headline"]), body)]
contact = [P["location"]]
if arg.private:
    c = json.loads(pathlib.Path(arg.private).read_text("utf-8"))
    contact += [link("mailto:" + c["email"], c["email"])] if c.get("email") else []
    contact += [c["phone"]] if c.get("phone") else []
out.append(Paragraph(" | ".join(contact), body))
out.append(Paragraph(" | ".join(link(P["links"][k], short(P["links"][k]).split("&")[0]) for k in ("LinkedIn", "GitHub", "Google Scholar")), body))

def section(title, flow):
    top = [Paragraph(title, head), HRFlowable(width="100%", thickness=.7, color="#111111", spaceBefore=1, spaceAfter=4)]
    first, *rest = flow
    out.append(KeepTogether(top + (first if isinstance(first, list) else [first])))
    for f in rest: out.append(KeepTogether(f) if isinstance(f, list) else f)

section("Summary", [Paragraph(escape(P["summary"]), body)])
section("Work Experience", [[Paragraph(escape(j["role"]), job), Paragraph(f'{escape(j["org"])} | {j["from"]} - {j["to"]}', body),
                             *[Paragraph(escape(x), item, bulletText="\u2022") for x in j["points"]], Spacer(1, 5)] for j in P["experience"]])
section("Education", [[Paragraph(escape(e["degree"]), job), Paragraph(f'{escape(e["org"])} | {e["from"]} - {e["to"]} | {escape(e["note"])}', body), Spacer(1, 3)] for e in P["education"]])
section("Skills", [Paragraph(f'<b>{escape(s["name"])}:</b> {escape(", ".join(s["items"]))}', style("s", spaceAfter=2)) for s in P["skills"]])
section("Awards", [Paragraph(f'<b>{escape(a["name"])}</b>, {escape(a["for"])}, {a["year"]}', item, bulletText="\u2022") for a in P["awards"]])
section("Selected Publications", [Paragraph(f'{escape(p["authors"])}. "{escape(p["title"])}". {escape(p["venue"])}, {p["year"]}.'
        + (f' {p["award"]} award.' if p.get("award") else "") + (f' {link("https://doi.org/" + p["doi"], "doi.org/" + p["doi"])}' if p.get("doi") else ""), pub)
        for p in P["publications"] if p.get("selected")] + [Paragraph("Full list: " + link(P["links"]["Google Scholar"], "Google Scholar"), body)])

target = ROOT / ("cv/private" if arg.private else "cv") / (P["name"].replace(" ", "_") + "_CV.pdf")
target.parent.mkdir(parents=True, exist_ok=True)
SimpleDocTemplate(str(target), pagesize=A4, leftMargin=17*mm, rightMargin=17*mm, topMargin=14*mm, bottomMargin=13*mm,
                  title=P["name"] + " - CV", author=P["name"], subject="Curriculum vitae", keywords="network reliability, optimization, Python", lang="en").build(out)
print(target)
