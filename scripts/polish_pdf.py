import io
import os
import pymupdf
from PIL import Image as PILImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIG_PDF = os.path.join(BASE_DIR, "data", "original.pdf")
OUT_PDF = os.path.join(BASE_DIR, "data", "polished.pdf")

styles = getSampleStyleSheet()
S_TITLE = ParagraphStyle(
    "TitleClean", parent=styles["Title"], fontName="Helvetica-Bold", fontSize=18,
    leading=22, alignment=TA_CENTER, spaceAfter=10, textColor=colors.HexColor("#0f172a")
)
S_H1 = ParagraphStyle(
    "H1Clean", parent=styles["Heading1"], fontName="Helvetica-Bold", fontSize=14,
    leading=18, alignment=TA_CENTER, spaceBefore=6, spaceAfter=8, textColor=colors.HexColor("#0f172a")
)
S_H2 = ParagraphStyle(
    "H2Clean", parent=styles["Heading2"], fontName="Helvetica-Bold", fontSize=11.5,
    leading=15, alignment=TA_LEFT, spaceBefore=8, spaceAfter=4, textColor=colors.HexColor("#1e293b")
)
S_BODY = ParagraphStyle(
    "BodyClean", parent=styles["Normal"], fontName="Helvetica", fontSize=10.5,
    leading=15, alignment=TA_JUSTIFY, spaceAfter=6, textColor=colors.HexColor("#1e293b")
)
S_LEFT = ParagraphStyle(
    "LeftClean", parent=styles["Normal"], fontName="Helvetica", fontSize=10.5,
    leading=14.5, alignment=TA_LEFT, spaceAfter=4, textColor=colors.HexColor("#1e293b")
)
S_CENTER = ParagraphStyle(
    "CenterClean", parent=styles["Normal"], fontName="Helvetica", fontSize=11,
    leading=15, alignment=TA_CENTER, spaceAfter=5, textColor=colors.HexColor("#1e293b")
)
S_BULLET = ParagraphStyle(
    "BulletClean", parent=styles["Normal"], fontName="Helvetica", fontSize=10,
    leading=14, alignment=TA_LEFT, leftIndent=16, firstLineIndent=-10, spaceAfter=3,
    textColor=colors.HexColor("#1e293b")
)
S_TH = ParagraphStyle(
    "TH", parent=styles["Normal"], fontName="Helvetica-Bold", fontSize=8,
    leading=10, alignment=TA_CENTER, textColor=colors.white
)
S_TD = ParagraphStyle(
    "TD", parent=styles["Normal"], fontName="Helvetica", fontSize=8,
    leading=10, alignment=TA_CENTER, textColor=colors.HexColor("#0f172a")
)


def extract_page_images(orig_doc: pymupdf.Document, page_num_1based: int) -> list[io.BytesIO]:
    page = orig_doc[page_num_1based - 1]
    out = []
    seen = set()
    for info in page.get_images(full=True):
        xref = info[0]
        if xref in seen:
            continue
        seen.add(xref)
        try:
            img_dict = orig_doc.extract_image(xref)
            raw = img_dict["image"]
            pil = PILImage.open(io.BytesIO(raw))
            if pil.width < 40 or pil.height < 40:
                continue
            buf = io.BytesIO()
            if pil.mode in ("RGBA", "P"):
                pil = pil.convert("RGB")
            pil.save(buf, format="JPEG", quality=88)
            buf.seek(0)
            out.append(buf)
        except Exception:
            pass
    return out


def rl_img(buf: io.BytesIO, max_w: float = 5.8 * inch, max_h: float = 3.2 * inch) -> RLImage:
    buf.seek(0)
    pil = PILImage.open(buf)
    w, h = pil.size
    scale = min(max_w / w, max_h / h, 1.0)
    buf.seek(0)
    return RLImage(buf, width=w * scale, height=h * scale)


def make_pdf_bytes(flowables: list) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4, leftMargin=48, rightMargin=48, topMargin=44, bottomMargin=42
    )
    doc.build(flowables)
    return buf.getvalue()


def P(text: str, style=S_BODY) -> Paragraph:
    return Paragraph(text, style)


def B(text: str) -> Paragraph:
    return Paragraph(f"• &nbsp; {text}", S_BULLET)


def styled_table(rows: list[list[str]], col_widths: list[float]) -> Table:
    data = []
    for r_idx, row in enumerate(rows):
        st = S_TH if r_idx == 0 else S_TD
        data.append([Paragraph(str(cell), st) for cell in row])
    t = Table(data, colWidths=col_widths, repeatRows=1)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e293b")),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#94a3b8")),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LEFTPADDING", (0, 0), (-1, -1), 4),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    return t


def build_farmer_agronomy_section(
    farmer_num: int,
    farmer_name: str,
    season: str,
    crop_rows: list[list[str]],
    photos: list[io.BytesIO],
    income_img: io.BytesIO | None,
    land_total: str,
    land_cult: str,
    land_non: str,
    soil_depth: str,
    soil_fertility: str,
    kharif_crops: str,
    rabi_crops: str,
    summer_crops: str,
    area_kharif: str,
    area_rabi: str,
    area_summer: str,
    fym_qty: str,
    cows: str,
    buffaloes: str,
    goats: str,
    machinery_present: bool,
    loan_banks: str,
    cal_rows: list[list[str]],
    fertilizer_applied: str,
    threshing_method: str,
    winnowing_method: str,
) -> bytes:
    f = [
        P("Agronomical Interventions", S_H1),
        P(
            "In agronomical interventions, students are exposed to various crops and "
            "agronomical practices in farmers' fields, including production technology "
            "and crop management recorded in the prescribed proforma."
        ),
        P(f"<b>Farmer {farmer_num} — Format I: Details of Agricultural Operations</b>", S_H2),
        styled_table(
            [
                ["Field", "Details"],
                ["Host Farmer Name", farmer_name],
                ["Village / Block / District", "Sabhawala / Vikasnagar / Dehradun"],
                ["State", "Uttarakhand"],
                ["Cropping Season & Year", f"{season} • 2026–27"],
            ],
            [2.2 * inch, 4.4 * inch],
        ),
        Spacer(1, 10),
        styled_table(
            [
                [
                    "Field No.", "Area (ha)", "Crop / Variety", "Seed Rate & Method",
                    "Irrigation", "Plant Protection", "Harvesting",
                    "Transport & Threshing", "Main Yield", "By-product"
                ],
                *crop_rows,
            ],
            [0.42 * inch, 0.48 * inch, 0.78 * inch, 0.85 * inch, 0.65 * inch,
             0.72 * inch, 0.62 * inch, 0.82 * inch, 0.76 * inch, 0.50 * inch],
        ),
        Spacer(1, 10),
    ]

    for ph in photos:
        f.append(rl_img(ph, max_w=4.8 * inch, max_h=2.7 * inch))
        f.append(Spacer(1, 6))

    if income_img:
        f.append(P("<b>Estimated Value of Produce (Rs./ha)</b>", S_H2))
        f.append(rl_img(income_img, max_w=5.8 * inch, max_h=2.4 * inch))
        f.append(Spacer(1, 8))

    f.extend([
        P(f"<b>Background Information of Host Farmer ({farmer_name})</b>", S_H2),
        B(f"<b>1. Land Holding:</b> Total: {land_total} | Cultivable: {land_cult} | Non-cultivable: {land_non}"),
        B(f"<b>2. Soil Conditions:</b> Topography &gt;2%, Colour: Brown, Texture: Sandy, Depth: {soil_depth}, Fertility: {soil_fertility}"),
        B("<b>3. Annual District Rainfall:</b> 1,150 mm"),
        B("<b>4. Irrigation Facilities:</b> Source: Canal, LDPE (Rabi), Rainfall | Availability: Throughout year / Rainfall"),
        B("<b>5. Crops &amp; Varieties Grown:</b>"),
        B(f"<i>Kharif:</i> {kharif_crops}"),
        B(f"<i>Rabi:</i> {rabi_crops} &nbsp;|&nbsp; <i>Summer:</i> {summer_crops}"),
        B(f"<b>6. Cropped Area:</b> Kharif: {area_kharif} | Rabi: {area_rabi} | Summer: {area_summer}"),
        B("<b>7. Seeds:</b> Own seeds used; certified seeds procured from KVK Dhakrani"),
        B(f"<b>8. Agro-inputs:</b> {fym_qty}"),
        B("<b>9. Cultivation Practice:</b> Traditional (Broadcasting / Line sowing); Recommended: Line sowing"),
        B(f"<b>10. Livestock:</b> Cows: {cows} | She Buffaloes: {buffaloes} | Goats: {goats}"),
        B(f"<b>11. Farm Machinery:</b> Power tiller; Plough/Harrow/Leveler: {'Yes' if machinery_present else 'Not owned'}"),
        B("<b>12. Market &amp; Transport:</b> Vikasnagar Mandi &amp; Cold Storage (2 km); Bus &amp; Taxi; Nearest Railway: Dehradun (37.5 km)"),
        B(f"<b>13. Loan &amp; Tech Facilities:</b> {loan_banks} | Television, KVK Dhakrani, HENSAR (FPO)"),
        Spacer(1, 8),
        P("<b>14. Calendar of Farm Operations</b>", S_H2),
        styled_table(
            [["S. No.", "Month / Period", "Operation Performed"], *cal_rows],
            [0.7 * inch, 1.8 * inch, 4.1 * inch],
        ),
        Spacer(1, 8),
        B("<b>Land Preparation:</b> Ploughing/harrowing &amp; leveling done; soil &amp; water conservation practices followed."),
        B("<b>Seed Rate:</b> Paddy: 25 kg / 0.2 ha | Millet: 8 kg / 0.16 ha."),
        B(f"<b>Fertilizer Application:</b> Organic manure: FYM | Chemical fertilizer: {fertilizer_applied}."),
        B("<b>Aftercare &amp; Irrigation:</b> Manual hand weeding; irrigation in morning (20–25 days after sowing)."),
        B("<b>Plant Protection:</b> Pests/diseases at vegetative stage (low severity, ~10% damage); knapsack sprayer used."),
        B(f"<b>Harvesting &amp; Storage:</b> Transported on field; Threshing: {threshing_method}; Winnowing: {winnowing_method}; Stored in bags, sacks, bins; Sun drying."),
        Spacer(1, 12),
        P("<i>Signature of Student</i>", ParagraphStyle("Sig", parent=S_LEFT, alignment=2)),
    ])
    return make_pdf_bytes(f)


def main():
    orig = pymupdf.open(ORIG_PDF)
    out = pymupdf.open()

    def copy_orig(p1: int):
        out.insert_pdf(orig, from_page=p1 - 1, to_page=p1 - 1)

    def add_bytes(pdf_bytes: bytes):
        tmp = pymupdf.open("pdf", pdf_bytes)
        out.insert_pdf(tmp)

    # P1: Cover
    p1_imgs = extract_page_images(orig, 1)
    f1 = [
        Spacer(1, 24),
        P("Shri Guru Ram Rai University", S_TITLE),
        P("School of Agricultural Sciences", S_H1),
        Spacer(1, 14),
        P("<u>SURVEY REPORT</u>", S_H1),
        P("OF", S_CENTER),
        P("<b>Rural Agricultural Work Experience (RAWE)</b>", S_CENTER),
        P("&amp;", S_CENTER),
        P("<b>Agro-Industrial Attachment (AIA)</b>", S_CENTER),
        Spacer(1, 8),
        P("B.Sc. (Hons.) Agriculture — VII Semester", S_CENTER),
        Spacer(1, 16),
    ]
    if p1_imgs:
        f1.append(rl_img(p1_imgs[0], max_w=2.1 * inch, max_h=2.1 * inch))
        f1.append(Spacer(1, 20))
    f1.extend([
        P("<b><u>Submitted By:</u></b> Priya (Roll No: R231021046)", S_CENTER),
        Spacer(1, 8),
        P("<b><u>Submitted To:</u></b> Dr. Suneeta Singh", S_CENTER),
        Spacer(1, 24),
        P("B.Sc. (Hons.) Agriculture", S_CENTER),
        P("<b>December 2026</b>", S_CENTER),
    ])
    add_bytes(make_pdf_bytes(f1))

    # P2: Acknowledgement
    add_bytes(make_pdf_bytes([
        P("ACKNOWLEDGEMENT", S_H1),
        Spacer(1, 10),
        P(
            "My Rural Agricultural Work Experience at Krishi Vigyan Kendra, Dhakrani, Dehradun "
            "provided me with valuable practical experience under the guidance of Dr. A.K. Sharma "
            "and Dr. A.K. Singh, who mentored me throughout the training duration across all RAWE "
            "components: Village Attachment, Plant Clinic, Field and Horticultural Crop Management, "
            "Poultry Farming, and Village Attachment for socio-economic studies of farmers in selected "
            "villages. I express my sincere gratitude to everyone who supported me during the entire "
            "training period with their valuable advice, knowledge, and skills."
        ),
        Spacer(1, 8),
        P(
            "I am thankful to <b>Dr. Priyanka Bankoti</b> (Dean, School of Agriculture) who guided "
            "and supervised me in this project."
        ),
        P(
            "I am immensely grateful to <b>Dr. A.K. Sharma</b> (Head, KVK Dhakrani, Dehradun) who "
            "provided me with the opportunity to gain practical exposure at Krishi Vigyan Kendra, "
            "Dhakrani, Dehradun. I would also like to thank <b>Dr. Suneeta Singh</b> (RAWE Mentor) "
            "and <b>Dr. Tanuja Verma</b> (RAWE Coordinator) for their valuable guidance in completing "
            "this project."
        ),
    ]))

    # P3: Declaration
    add_bytes(make_pdf_bytes([
        P("DECLARATION", S_H1),
        Spacer(1, 10),
        P(
            "I hereby declare that the RAWE project report is an authenticated work carried out by me "
            "at Krishi Vigyan Kendra, Dhakrani, Dehradun (Uttarakhand) under the guidance of "
            "<b>Dr. Priyanka Bankoti</b> (Professor &amp; Dean) and <b>Dr. A.K. Sharma</b> (Head, KVK "
            "Dhakrani, Dehradun) in partial fulfilment of the requirements for the award of the degree "
            "of Bachelor of Science (Hons.) in Agriculture. I have utilized the requisite concepts and "
            "applied the required methodologies to analyze the primary data collected to reach the "
            "conclusions presented in this report."
        ),
        P(
            "I declare this report to be my original work and confirm that it has not been presented "
            "elsewhere for any other purpose."
        ),
        Spacer(1, 20),
        P("Date: _______________", S_LEFT),
        P("Place: KVK Dhakrani, Dehradun – 248142", S_LEFT),
        Spacer(1, 24),
        P("<b>Roll No.:</b> R231021046", S_LEFT),
        P("<b>Name:</b> Priya", S_LEFT),
        P("<b>Programme:</b> B.Sc. (Hons.) Agriculture, 7th Semester (4th Year)", S_LEFT),
    ]))

    # P4: Certificate-I
    p4_imgs = extract_page_images(orig, 4)
    f4 = [
        P("Shri Guru Ram Rai University", S_TITLE),
        P("Dehradun – 248001, Uttarakhand, India", S_CENTER),
        Spacer(1, 10),
    ]
    if p4_imgs:
        f4.append(rl_img(p4_imgs[0], max_w=1.8 * inch, max_h=1.8 * inch))
        f4.append(Spacer(1, 12))
    f4.extend([
        P("Certificate-I", S_H1),
        Spacer(1, 8),
        P(
            "This is to certify that <b>Priya</b> (Enrollment No. <b>R231021046</b>) performed "
            "Rural Agricultural Work Experience (RAWE) &amp; Agro-Industrial Attachment (AIA) in "
            "partial fulfilment of the requirements for completion of the degree of Bachelor of Science "
            "(Hons.) Agriculture under my supervision."
        ),
        P(
            "I recommend this piece of work for acceptance in partial fulfilment of the requirements "
            "for the degree of Bachelor of Science (Hons.) Agriculture of Shri Guru Ram Rai University, "
            "Dehradun, Uttarakhand for the academic year 2023–27."
        ),
        Spacer(1, 60),
        P("<b>Advisor:</b> Dr. Suneeta Singh", ParagraphStyle("R4", parent=S_LEFT, alignment=2)),
    ])
    add_bytes(make_pdf_bytes(f4))

    # P5: Certificate-II
    p5_imgs = extract_page_images(orig, 5)
    f5 = [
        P("Shri Guru Ram Rai University, Dehradun", S_TITLE),
        P("248001, Uttarakhand, India", S_CENTER),
        Spacer(1, 10),
    ]
    if p5_imgs:
        f5.append(rl_img(p5_imgs[0], max_w=1.8 * inch, max_h=1.8 * inch))
        f5.append(Spacer(1, 12))
    f5.extend([
        P("Certificate-II", S_H1),
        Spacer(1, 8),
        P(
            "This is to certify that <b>Priya</b> (Enrollment No. <b>R231021046</b>) performed "
            "Rural Agricultural Work Experience (RAWE) &amp; Agro-Industrial Attachment (AIA) in "
            "partial fulfilment of the requirements for completion of the degree of Bachelor of Science "
            "(Hons.) Agriculture and is permitted for submission of her RAWE report for the academic "
            "year 2026–27."
        ),
        Spacer(1, 60),
        styled_table(
            [
                ["Advisor", "Dean"],
                ["DR. SUNEETA SINGH\n(Department of Horticulture)", "DR. PRIYANKA BANKOTI\n(Department of Agronomy)"],
            ],
            [3.3 * inch, 3.3 * inch],
        ),
    ])
    add_bytes(make_pdf_bytes(f5))

    # P6–P8: Scanned Certificates (copy verbatim)
    for p in (6, 7, 8):
        copy_orig(p)

    # P9–P10: Executive Summary
    add_bytes(make_pdf_bytes([
        P("Executive Summary", S_H1),
        P(
            "The RAWE training and all its associated activities were completed at KVK Dhakrani, "
            "Dehradun, Uttarakhand under the guidance of experienced scientists and KVK staff."
        ),
        P(
            "For the village survey, we visited nearby villages around Chharba and collected primary "
            "agricultural data to understand the status, needs, and challenges of local farmers."
        ),
        P(
            "For Agronomical Interventions, we worked with State Varietal Trials (SVT), On-Farm "
            "Trials (OFT), polyhouses, fruit orchards, and kitchen gardens, monitoring crop growth, "
            "pests, diseases, and crop stages through maturity on a daily basis."
        ),
        P(
            "In the Plant Health Clinic, we began with field inspections to monitor and identify pests "
            "and diseases under faculty guidance, followed by studying their causal organisms and "
            "control measures."
        ),
        P(
            "In Soil Improvement Interventions, we performed soil sampling and testing to understand "
            "soil types, nutrient availability, and laboratory testing procedures using chemical "
            "reagents and equipment."
        ),
        P(
            "Under Fruits and Vegetables Interventions, we managed the kitchen garden and fruit "
            "orchards on the KVK premises and attended an exposure visit to a cold storage facility."
        ),
        P(
            "For Animal Production Interventions, we regularly visited the KVK Dairy Production Unit "
            "to gain practical knowledge of livestock breeds, feeding, and disease management."
        ),
        P(
            "In Extension and Transfer of Technology activities, we learned extension methodologies "
            "from specialists, interacted with farmers, and visited ongoing projects such as NICRA "
            "and Frontline Demonstrations (FLDs)."
        ),
        Spacer(1, 6),
        P("<b>Key Learnings &amp; Activities:</b>", S_H2),
        B("Cross breeding &amp; breeds of cow and buffalo; dairy functioning"),
        B("Preparation of Jeevamrit &amp; Beejamrit; soil sample testing"),
        B("Seed production, nursery raising &amp; horticulture crops at KVK"),
        B("Ongoing national projects such as NICRA &amp; KVK extension meetings"),
        B("Value-added products: Mandua cookies, Mandua cake, squash, jam, mushroom pickle &amp; banana chips"),
        B("Plant health clinic &amp; village survey of major farmer problems"),
    ]))

    # P11: Intro KVK Dhakrani
    add_bytes(make_pdf_bytes([
        P("Introduction to KVK Dhakrani, Dehradun", S_H1),
        P(
            "Krishi Vigyan Kendra (KVK) Dhakrani is an agricultural extension center in Dehradun, "
            "Uttarakhand that promotes and develops agriculture in the region."
        ),
        B("<b>Location:</b> Herbertpur, Dehradun"),
        B("<b>Established:</b> December 2004 by G.B. Pant University of Agriculture and Technology (GBPUAT) in collaboration with ICAR"),
        B("<b>Objectives:</b> To promote agriculture and allied sectors through demonstrations, training, and assessment of new technologies"),
        B("<b>Activities:</b> Demonstrations on crop production, vegetable production, soil health, and allied fields"),
        B("<b>Benefits:</b> Provides entrepreneurship guidance and helps farmers participate in agricultural planning. KVKs are part of NARS and funded by the Government of India (first KVK: 1974, Puducherry)."),
        P("<b>Vision:</b>", S_H2),
        P("To lead India towards attaining sustainable food, nutritional, environmental, and livelihood security of rural households through agricultural research and education."),
        P("<b>Mission:</b>", S_H2),
        B("<b>Training:</b> Training farmers, rural women, youth, and agriculture officers on latest technologies"),
        B("<b>Demonstrations:</b> Conducting on-farm trials (OFTs) and demonstrations suited to farmer needs"),
        B("<b>Research:</b> Testing and verifying technologies in socio-economic conditions to identify constraints"),
        B("<b>Capacity Building &amp; Technology Assessment:</b> Building stakeholder capacity and refining location-specific modules"),
        B("<b>Planning &amp; Resource Creation:</b> Using participatory approaches in planning, implementing, executing, and evaluating; creating technical manpower and assets"),
    ]))

    # P12–P13: Intro RAWE & Dehradun
    p12_imgs = extract_page_images(orig, 12)
    f12 = [
        P("Introduction of RAWE", S_H1),
        P(
            "Agricultural education is an important tool for ensuring increased agricultural "
            "productivity, sustainability, environmental and ecological security, profitability, job "
            "security, and equity. In India, the Randhawa Committee (1992) recommended the Rural "
            "Agricultural Work Experience (RAWE) Programme to impart practical, production-oriented "
            "education for undergraduate agriculture degrees."
        ),
        P("About District Dehradun", S_H2),
        P(
            "Nestled in the Himalayan foothills, Dehradun is one of India's oldest cities and "
            "serves as the provisional capital of Uttarakhand (established Nov 2000). Known as the "
            "'Abode of Drona', it hosts premier national institutes including ONGC, Survey of India, "
            "Forest Research Institute (FRI), Indian Institute of Petroleum (IIP), IMA, RIMC, IGNFA, "
            "and LBSNAA, and is famous for Basmati rice, tea, and litchi gardens."
        ),
        P(
            "The district is named after Dehra Dun ('dera' meaning camp, established by Guru Ram Rai "
            "in Khurbura/Dhamawala; 'dun' meaning valley at the foot of mountains, also linked to "
            "Dronashram). Dehradun borders Uttarkashi (North), Tehri &amp; Pauri Garhwal (East), "
            "Saharanpur (South), Haridwar (South tip), and Sirmaur/Himachal Pradesh across the Tons "
            "and Yamuna rivers (West). Coordinates: 29°58'–31°02'30\" N, 77°34'45\"–78°18'30\" E | "
            "Area: 3,088 sq km | Altitude: 640 m (2,100 ft)."
        ),
    ]
    if p12_imgs:
        f12.append(rl_img(p12_imgs[0], max_w=4.4 * inch, max_h=3.6 * inch))
    f12.extend([
        P("Agricultural Scenario", S_H2),
        P(
            "Dehradun spans sub-tropical to high-altitude cold-desert agro-climatic zones. "
            "Uttarakhand has an estimated net sown area of 7,81,289 ha (56.8% hills, 43.2% plains), "
            "with over 75% of the population dependent on agriculture. To address low productivity, "
            "GBPUAT Pantnagar established KVK Dehradun in Dec 2004 with ICAR to conduct demonstrations "
            "via 'learning by seeing' and 'learning by doing' in crop production, protected vegetable "
            "cultivation, off-season mountain vegetables, soil health, IPM, mechanization, backyard "
            "poultry, value addition, and women's SHGs."
        ),
    ])
    add_bytes(make_pdf_bytes(f12))

    # P14–P15: Components of RAWE
    add_bytes(make_pdf_bytes([
        P("Components of RAWE", S_H1),
        B("1. Rural Agricultural Work Experience (RAWE)"),
        B("2. Agro-Industrial Attachment (AIA)"),
        P("Component-1: Rural Agricultural Work Experience (RAWE)", S_H2),
        P(
            "RAWE is a compulsory course offered to B.Sc. (Hons.) Agriculture students to understand "
            "rural situations, technology adoption status, farmer problems, and develop skills for "
            "working with farm families."
        ),
        B("To develop understanding of community life and diverse rural situations."),
        B("To familiarize students with socio-economic conditions of farmers and agricultural problems."),
        B("To provide practical training in crop production through work experience."),
        B("To develop skills in using extension teaching methods for technology transfer."),
        B("To apply a learner-centered approach using 'learning by doing' and 'seeing is believing'."),
        P("Component-2: Agro-Industrial Attachment (AIA)", S_H2),
        P(
            "Mandatory in-plant training (up to 10 weeks) in the final semester to expose students "
            "to industrial environments, materials, machinery, shop management, worker psychology, "
            "departmental responsibilities, and entrepreneurship."
        ),
        P("Focus Areas &amp; Orientation Programme", S_H2),
        B("Interactions with farmers, KVK, NGOs, state departments, and industries."),
        B("1-week orientation at SGRRU (with Dean Dr. Priyanka Bankoti) and 1-day orientation at KVK Dhakrani (with Dr. A.K. Sharma, Dr. A.K. Singh, and Dr. D.K. Chaurasiya)."),
    ]))

    # P16: Layout of KVK
    p16_imgs = extract_page_images(orig, 16)
    f16 = [
        P("Layout of KVK Dhakrani, Dehradun", S_H1),
        P(
            "Dehradun comprises varied agro-climatic zones from sub-tropical to high-altitude cold "
            "deserts. With 7,81,289 ha net sown area in the state (56.8% hill, 43.2% plains), "
            "agriculture, horticulture, and animal husbandry sustain over 75% of the population."
        ),
        Spacer(1, 10),
    ]
    if p16_imgs:
        f16.append(rl_img(p16_imgs[0], max_w=6.0 * inch, max_h=4.8 * inch))
    add_bytes(make_pdf_bytes(f16))

    # P17: Trainee's Diary Day 1-2
    p17_imgs = extract_page_images(orig, 17)
    f17 = [
        P("Trainee's Diary — KVK Dhakrani, Dehradun", S_H1),
        P(
            "During RAWE &amp; AIA training at KVK Dhakrani, we were exposed to field and off-field "
            "agricultural activities under the continuous supervision of KVK faculty."
        ),
        P("<b>Week 1 — Day 1 &amp; Day 2 (06–07 July 2026)</b>", S_H2),
        P("General introduction to KVK Dhakrani by Dr. A.K. Singh and Dr. A.K. Sharma (Head of KVK)."),
        Spacer(1, 8),
    ]
    for img in p17_imgs:
        f17.append(rl_img(img, max_w=5.4 * inch, max_h=2.7 * inch))
        f17.append(Spacer(1, 6))
    add_bytes(make_pdf_bytes(f17))

    # P18: Beejamrit & Jeevamrit
    add_bytes(make_pdf_bytes([
        P("Preparation of Beejamrit and Jeevamrit", S_H1),
        P("1. Beejamrit", S_H2),
        P(
            "Beejamrit is a natural seed treatment solution prepared using cow dung, cow urine, lime, "
            "forest soil, and water. It protects seeds from seed-borne and soil-borne diseases and "
            "promotes healthy germination."
        ),
        B("<b>Ingredients:</b> Fresh cow dung (5 kg), Cow urine (5 L), Forest soil (1 handful), Lime (50 g), Water (20 L)"),
        B("<b>Procedure:</b> Tie 5 kg fresh cow dung in a cotton cloth and soak in 20 L water to extract liquid. Add 5 L cow urine, a handful of forest soil, and 50 g lime dissolved in water. Mix thoroughly."),
        Spacer(1, 8),
        P("2. Jeevamrit", S_H2),
        P(
            "Jeevamrit is a natural liquid biofertilizer prepared from cow dung, cow urine, jaggery, "
            "pulse flour, forest soil, and water. It increases microbial activity and improves soil fertility."
        ),
        B("<b>Ingredients:</b> Fresh cow dung (10 kg), Cow urine (10 L), Jaggery (2 kg), Pulse flour (2 kg), Forest soil (1 handful), Water (200 L)"),
        B("<b>Procedure:</b> Take 200 L water in a drum; add 10 kg fresh cow dung, 10 L cow urine, 2 kg jaggery, 2 kg pulse flour, and a handful of forest soil. Mix properly, keep in shade for 48 hours, and stir twice daily."),
    ]))

    # P19: Photo page
    copy_orig(19)

    # P20–P22: Orchards
    p20_imgs = extract_page_images(orig, 20)
    f20 = [
        P("Day 3: Field Visit of KVK Orchards (08 July 2026)", S_H1),
        P("Guava Mother Orchard (High-Density Planting System — HDP)", S_H2),
        B("<b>Crop:</b> Guava (<i>Psidium guajava</i>) | <b>Varieties:</b> 20 | <b>Spacing:</b> 3×3 m | <b>Planted:</b> 31.07.2021 | <b>Plants:</b> 400"),
        B("<b>Varieties:</b> Behat Coconut, Allahabadi Safeda, Barafkhana, G. Vilas, Hisar Safeda, L-49, Lalit, Seedless / Punjab Apple Guava, Shweta, Taiwan Pink, Taiwan White, VNR-7, Pant Prabhat, Red Fleshed, Punjab Kiran, Punjab Safeda."),
    ]
    if p20_imgs:
        f20.append(rl_img(p20_imgs[0], max_w=5.2 * inch, max_h=2.8 * inch))
    add_bytes(make_pdf_bytes(f20))

    p21_imgs = extract_page_images(orig, 21)
    p22_imgs = extract_page_images(orig, 22)
    f21 = [
        P("Mango, Temperate Fruit &amp; Litchi Orchards", S_H1),
        P("Mango Mother Orchard (HDP)", S_H2),
        B("<b>Crop:</b> Mango (<i>Mangifera indica</i>) | <b>Varieties:</b> 12 | <b>Spacing:</b> 5×5 m | <b>Planted:</b> 15.08.2021"),
        B("<b>Varieties:</b> Ambika, Pusa Arunika, Pusa Arunima, Pusa Lalima, Pusa Pitambar, Pusa Pratibha, Pusa Shrestha, Pusa Surya, Mallika, Amrapali, Sensation, Tommy Atkins."),
    ]
    if p21_imgs:
        f21.append(rl_img(p21_imgs[0], max_w=4.4 * inch, max_h=2.0 * inch))
    f21.extend([
        P("Temperate Fruit Orchard (Square System, 3×3 m, Planted 02.02.2022)", S_H2),
        B("<b>Peach (160 plants, 8 varieties):</b> Florida King, Sharbati, Pant Prabhat, Florida Gold, Shan-e-Punjab, FLS 1633, Saharanpur Prabhat, Red June"),
        B("<b>Plum (60 plants, 3 varieties):</b> Kala Amritsari, Satluj Purple, Green Gage | <b>Apple &amp; Pear (80 plants, 4 varieties):</b> Anna, Dorset, Herman-99, Tropical Beauty"),
        P("Litchi Garden Exhibition Block (Rose Scented • 1.20 ha • 8×6 m • Est. Aug 2005)", S_H2),
    ])
    if p22_imgs:
        f21.append(rl_img(p22_imgs[0], max_w=4.4 * inch, max_h=2.1 * inch))
    add_bytes(make_pdf_bytes(f21))

    # P23–P25: Days 4-10
    p23_imgs = extract_page_images(orig, 23)
    p24_imgs = extract_page_images(orig, 24)
    p25_imgs = extract_page_images(orig, 25)
    f23 = [
        P("Crop Cafeteria &amp; Field Operations (Days 4–10)", S_H1),
        B("<b>Crop Demonstration Area (Crop Cafeteria):</b> Kharif (Corn, Paddy, Urad, Moong, Cowpea) &amp; Rabi (Wheat, Mustard, Lentils, Peas, Gram)"),
        B("<b>Day 4 (09 July 2026):</b> Holiday"),
        B("<b>Day 5 (10 July 2026):</b> Lecture on Principles of Organic Farming &amp; Goat Farming Demonstration Unit (Dr. A.K. Singh); Assignment on Pearson Square method"),
        B("<b>Days 6–7 (11–12 July 2026):</b> Holiday"),
        B("<b>Day 8 (13 July 2026):</b> Harvesting Practices — proper post-harvest handling of chillies, bitter gourd, brinjal, and ridge gourd in polyhouse"),
        B("<b>Day 9 (14 July 2026):</b> Line Sowing of Finger Millet (<i>Eleusine coracana</i>, var. VL-379, Poaceae, 2n=36) &amp; Napier Grass Rootstock (var. Telangana 1)"),
        B("<b>Day 10 (15 July 2026):</b> Lecture on Agronomical Practices — Irrigation, Cropping Systems, Weed Control &amp; Integrated Pest Management (IPM)"),
    ]
    for img in (p23_imgs[:1] + p24_imgs[:1] + p25_imgs[:1]):
        f23.append(Spacer(1, 4))
        f23.append(rl_img(img, max_w=4.4 * inch, max_h=1.9 * inch))
    add_bytes(make_pdf_bytes(f23))

    # P26–P29: SHC, Moringa/Bamboo, Agro-Climatic Zones, Azolla
    p26_imgs = extract_page_images(orig, 26)
    p27_imgs = extract_page_images(orig, 27)
    p28_imgs = extract_page_images(orig, 28)
    f26 = [
        P("Soil Health Card, Plantation Drive &amp; Azolla Cultivation", S_H1),
        P("Contemporary Development of Agriculture &amp; Soil Health Card (SHC)", S_H2),
        P(
            "Launched on February 19, 2015, the Soil Health Card scheme provides farmers with "
            "crop-specific nutrient and fertilizer recommendations to improve soil health and "
            "productivity while addressing widespread N, P, K, and S deficiencies."
        ),
        P("Day 12 (17 July 2026): Plantation Drive of Moringa &amp; Bamboo (Harela Utsav)", S_H2),
        B("<b>Moringa (<i>Moringa oleifera</i>, Moringaceae):</b> Pit size 45×45×45 cm, Spacing 3×3 m, Monsoon planting with FYM"),
        B("<b>Bamboo (Poaceae):</b> Pit size 60×60×60 cm, Spacing 5×5 m, Monsoon planting with FYM"),
    ]
    if p27_imgs:
        f26.append(rl_img(p27_imgs[0], max_w=4.2 * inch, max_h=2.0 * inch))
    f26.extend([
        P("Day 13 (18 July 2026): Agro-Climatic Zones in India (Dr. A.K. Singh)", S_H2),
        P("ICAR has identified 15 agro-climatic zones in India (e.g., Western Himalayas, Western Coastal Plains &amp; Ghats, Gujarat Plains &amp; Hills) to guide location-specific agricultural strategies."),
        P("Day 15–16 (20–21 July 2026): Azolla Cultivation ('Green Gold')", S_H2),
        B("<b>Why Green Gold:</b> 25–35% protein feed, nitrogen-fixing biofertilizer (<i>Anabaena azollae</i>), doubles biomass in 3–5 days, suppresses paddy weeds."),
        B("<b>Cultivation Steps:</b> Partially shaded pond (10–20 cm deep) → 2–3 cm soil + 2 kg/sq.m cow dung + 10–20 g/sq.m superphosphate → Inoculate 300–500 g/sq.m Azolla (5–10 cm water, pH 5.5–7.0) → Harvest in 10–15 days."),
    ])
    if p28_imgs:
        f26.append(rl_img(p28_imgs[-1], max_w=4.4 * inch, max_h=2.0 * inch))
    add_bytes(make_pdf_bytes(f26))

    # P30–P37: Plant Clinic, Natural Farming, Protected Cultivation, Evolution
    p30_imgs = extract_page_images(orig, 30)
    p32_imgs = extract_page_images(orig, 32)
    p34_imgs = extract_page_images(orig, 34)
    p37_imgs = extract_page_images(orig, 37)
    f30 = [
        P("Plant Clinic, Natural Farming &amp; Protected Cultivation", S_H1),
        P("Plant Disease Diagnosis (Dr. Sanjay)", S_H2),
        B("<b>1. Observe Symptoms:</b> Leaf spots, yellowing, curling, necrosis; stem rot/cankers; root decay; fruit molds/rot."),
        B("<b>2. Inspect Pathogens &amp; Environment:</b> Fungal (powdery growth/spores), Bacterial (water-soaked lesions/ooze), Viral (mosaic/distortion), Pests, Humidity &amp; Soil Drainage."),
        B("<b>3. Kharif Crop Diseases:</b> Rice Blast (<i>Magnaporthe oryzae</i>), Sheath Blight (<i>Rhizoctonia solani</i>), Bacterial Leaf Blight (<i>Xanthomonas oryzae</i>), Downy Mildew, Cotton Bacterial Blight &amp; Wilt, Soybean Rust."),
        B("<b>4. Management:</b> Cultural practices, seed treatment, bioagents (<i>Trichoderma</i>, <i>Pseudomonas fluorescens</i>) &amp; Integrated Disease Management (IDM)."),
    ]
    if p30_imgs:
        f30.append(rl_img(p30_imgs[0], max_w=4.2 * inch, max_h=2.2 * inch))
    f30.extend([
        P("Day 17 (22 July 2026): Introduction to Natural Farming (Dr. A.K. Singh)", S_H2),
        P("Popularized by Masanobu Fukuoka, natural farming emphasizes zero tillage, no synthetic chemicals, indigenous seeds, mulching, intercropping, and biodiversity."),
        P("Day 18 (23 July 2026): Protected Cultivation &amp; Evolution of Indian Agriculture", S_H2),
        P("Dr. Bijeta covered Controlled Environment Agriculture (polyhouses, greenhouses, shade nets, drip irrigation). Dr. A.K. Sharma traced Indian agriculture from 9000 BCE to >1,300 million tonnes production in 2021–22."),
    ])
    if p37_imgs:
        f30.append(rl_img(p37_imgs[0], max_w=4.4 * inch, max_h=2.0 * inch))
    f30.append(P("<b>Days 19–22 (24–27 July 2026):</b> Village Survey in Sabhawala (Vikasnagar) — Farmers 1 to 5.", S_LEFT))
    add_bytes(make_pdf_bytes(f30))

    # P38: Village Survey
    p38_imgs = extract_page_images(orig, 38)
    f38 = [
        P("Village Survey — Sabhawala (Vikasnagar, Dehradun)", S_H1),
        P(
            "A village survey is the process of studying rural change, identifying key problems and "
            "opportunities faced by farmers, and determining their information needs to deliver "
            "responsive extension services."
        ),
        B("To assess the agricultural needs of farmers."),
        B("To study personal and socio-economic characteristics of rural farmers in Village Sabhawala (Vikasnagar), District Dehradun."),
        Spacer(1, 10),
    ]
    if p38_imgs:
        f38.append(rl_img(p38_imgs[0], max_w=5.2 * inch, max_h=4.0 * inch))
    add_bytes(make_pdf_bytes(f38))

    # P39: Scanned Hindi permission letter (copy verbatim)
    copy_orig(39)

    # P40: Introduction to Sabhawala
    add_bytes(make_pdf_bytes([
        P("Introduction — Village Sabhawala", S_H1),
        P(
            "The survey assessed farmer needs across crop and livestock husbandry, marketing, funding "
            "options, value addition, agricultural machinery, post-harvest management, and manures &amp; "
            "fertilizers to support demand-driven extension and farmer participation."
        ),
        P("Profile of Village Sabhawala (Vikasnagar)", S_H2),
        styled_table(
            [
                ["Parameter", "Details"],
                ["Block / District / State", "Vikasnagar / Dehradun / Uttarakhand"],
                ["PIN Code", "248197"],
                ["Total Geographical Area", "558 hectares"],
                ["Parliamentary Constituency", "Tehri Garhwal"],
                ["Local Language", "Hindi (Atten Bagh)"],
                ["Total Population", "5,787"],
                ["Total Number of Houses", "1,109"],
            ],
            [2.6 * inch, 4.0 * inch],
        ),
    ]))

    # Farmers 1..5 cleanly formatted
    # Farmer 1 (Krishan) — photos on P42, income on P43
    p42_imgs = extract_page_images(orig, 42)
    p43_imgs = extract_page_images(orig, 43)
    add_bytes(build_farmer_agronomy_section(
        1, "Krishan", "Kharif",
        [
            ["01", "0.03", "Paddy (Local)", "3 kg / 0.34 ha; No seed treatment", "4–6× Canal", "Light traps, Carbofuran", "October", "Manual / On field", "Grain: 1 q / 0.03 ha", "0.2 q"],
            ["02", "0.02", "Finger Millet (VL-Mandua 382)", "4 kg / 0.03 ha", "Rainfed", "Quinalphos", "October", "Manual", "Grain: 3 q / 0.02 ha", "—"],
            ["03", "0.16", "Barnyard Millet (Local)", "6–7 kg", "Rainfed", "—", "October", "Manual", "4 q / 0.16 ha", "—"],
        ],
        p42_imgs, p43_imgs[0] if p43_imgs else None,
        "0.06 ha", "0.05 ha", "0.01 ha", "50 cm (medium)", "OC=0.72, N=315, P=91.4, K=56.12",
        "Paddy (local), Finger millet (Mandua), Barnyard millet (Local), Arhar (VL-Arhar 01), Tur, Gahat (VL-Gahat-19)",
        "Wheat, Pea, Cole Crops", "Summer Squash",
        "0.5–0.7 ha", "0.7–1.0 ha", "0.5 ha",
        "FYM = 5–7 tonnes, Urea, DAP", "3", "1 (She)", "—", True,
        "SBI, PNB, Cooperative Bank",
        [
            ["1", "August", "Weeding (rice, millets, pulses)"],
            ["2", "Late Oct", "Harvesting"],
            ["3", "November", "Land preparation for wheat sowing"],
            ["4", "Late Nov", "Sowing of wheat"],
        ],
        "Urea", "Manual", "Manual"
    ))

    # Farmer 2 (Saroj) — photo on P50, income on P51
    p50_imgs = extract_page_images(orig, 50)
    p51_imgs = extract_page_images(orig, 51)
    add_bytes(build_farmer_agronomy_section(
        2, "Saroj", "Kharif",
        [
            ["01", "0.03", "Paddy (Local)", "2.5 kg/ha", "4–6× Canal / Rainfed", "Light traps, Carbofuran", "October", "Manual / On field", "Grain: 1 q / 0.03 ha", "—"],
            ["02", "0.02", "Finger Millet (VL-Mandua 382)", "4 kg / 0.03 ha", "Rainfed", "Quinalphos", "October", "Manual", "Grain: 3 q / 0.02 ha", "—"],
            ["03", "0.16", "Madira (Barnyard Millet)", "6–7 kg", "Rainfed", "—", "October", "Manual", "4 q / 0.16 ha", "—"],
        ],
        p50_imgs, p51_imgs[0] if p51_imgs else None,
        "0.07 ha", "0.04 ha", "0.03 ha", "40 cm (medium)", "OC=0.72, N=412, P=92.4, K=60.12",
        "Paddy (local), Finger millet / Madira, Arhar (VL-Arhar 01), Tur, Bhatt (VL-Bhatt-65)",
        "Wheat, Pea, Cole Crops", "Summer Squash",
        "0.04–0.05 ha", "0.03–0.04 ha", "0.02 ha",
        "FYM = 10–15 tonnes", "2", "1 (She)", "0", False,
        "SBI, PNB, Cooperative Bank",
        [
            ["1", "August", "Weeding (rice, millets, pulses)"],
            ["2", "Late Oct", "Harvesting"],
            ["3", "November", "Land preparation for wheat sowing"],
            ["4", "Late Nov", "Sowing of wheat"],
        ],
        "FYM only", "Manual beating", "Fan"
    ))

    # Farmer 3 (Rangilal) — photos on P58, income on P59
    p58_imgs = extract_page_images(orig, 58)
    p59_imgs = extract_page_images(orig, 59)
    add_bytes(build_farmer_agronomy_section(
        3, "Rangilal", "Kharif",
        [
            ["01", "0.03", "Finger Millet (Local)", "N/A", "Rainfed", "—", "October", "Manual / On field", "Grain: 1.2 q / 0.03 ha", "—"],
            ["02", "0.04", "Paddy (Local)", "4 kg / 0.03 ha", "Rainfed", "Quinalphos", "March–April", "Manual", "Grain: 2 q / 0.04 ha", "—"],
        ],
        p58_imgs, p59_imgs[0] if p59_imgs else None,
        "0.08 ha", "0.06 ha", "0.02 ha", "50 cm (medium)", "Fertile",
        "Finger millet (VL-Mandua 392), Arhar (VL-Arhar 01), Tur, Gahat (VL-Gahat-19)",
        "Wheat, Pea, Rai, Palak", "Pumpkin, Gourds",
        "0.5–0.7 ha", "0.7–1.0 ha", "0.5 ha",
        "FYM = 20 tonnes", "2", "1 (She)", "—", False,
        "Cooperative Banks",
        [["1", "Kharif / Rabi", "Standard ploughing, weeding & harvesting operations"]],
        "FYM", "Manual", "Manual"
    ))

    # Farmer 4 (Bhrampal) — photos on P65, P66
    p65_imgs = extract_page_images(orig, 65)
    p66_imgs = extract_page_images(orig, 66)
    add_bytes(build_farmer_agronomy_section(
        4, "Bhrampal", "Kharif",
        [
            ["01", "0.04", "Paddy (Local)", "4 kg / 0.04 ha; No seed treatment", "Rainfed", "—", "March–April", "Manual / On field", "Grain: 1 q / 0.03 ha", "—"],
            ["02", "0.02", "Maize (Local)", "4 kg / 0.03 ha", "Rainfed", "Quinalphos", "October", "Manual", "Grain: 3 q / 0.02 ha", "—"],
        ],
        p65_imgs[:1] + p66_imgs[:1], p66_imgs[1] if len(p66_imgs) > 1 else None,
        "0.08 ha", "0.06 ha", "0.02 ha", "50 cm (medium)", "Fertile",
        "Finger millet (VL-Mandua 392), Arhar (VL-Arhar 01), Tur, Gahat (VL-Gahat-19)",
        "Wheat, Pea, Rai, Palak", "Pumpkin, Gourds",
        "0.5–0.7 ha", "0.7–1.0 ha", "0.5 ha",
        "FYM = 20 tonnes", "2", "1 (She)", "—", False,
        "Cooperative Banks",
        [["1", "Kharif / Rabi", "Standard ploughing, weeding & harvesting operations"]],
        "FYM", "Manual", "Manual"
    ))

    # Farmer 5 (Riyazul) — photos on P73, income on P74
    p73_imgs = extract_page_images(orig, 73)
    p74_imgs = extract_page_images(orig, 74)
    add_bytes(build_farmer_agronomy_section(
        5, "Riyazul", "Kharif",
        [
            ["01", "0.02", "Horse Gram", "8 kg", "Rainfed", "—", "October", "Manual / On field", "1 q", "—"],
            ["02", "0.02", "Finger Millet (VL-Mandua)", "3.5 kg / 0.03 ha", "Rainfed", "Quinalphos", "October", "Manual", "Grain: 3 q / 0.02 ha", "—"],
            ["03", "0.16", "Arhar (VL-Arhar 01)", "3–4 kg", "Rainfed", "—", "November", "Manual", "40 kg / 0.16 ha", "—"],
        ],
        p73_imgs, p74_imgs[0] if p74_imgs else None,
        "0.08 ha", "0.06 ha", "0.02 ha", "50 cm (medium)", "Fertile",
        "Finger millet (VL-Mandua 392), Arhar (VL-Arhar 01), Tur, Gahat (VL-Gahat-19)",
        "Wheat, Pea, Rai, Palak", "Pumpkin, Gourds",
        "0.5–0.7 ha", "0.7–1.0 ha", "0.5 ha",
        "FYM = 20 tonnes", "2", "1 (She)", "—", False,
        "Cooperative Banks",
        [["1", "Kharif / Rabi", "Standard ploughing, weeding & harvesting operations"]],
        "FYM", "Manual", "Manual"
    ))

    # P79–P99: Scanned Soil, Livestock, Extension & Plant Clinic forms (copy verbatim)
    for p in range(79, 100):
        copy_orig(p)

    # P100: AIA Cover
    add_bytes(make_pdf_bytes([
        Spacer(1, 180),
        P("AIA", S_TITLE),
        P("(Agro-Industrial Attachment)", S_H1),
    ]))

    # P101–P105: AIA photo collages & flowcharts (copy verbatim)
    for p in range(101, 106):
        copy_orig(p)

    # P106: Conclusion
    p106_imgs = extract_page_images(orig, 106)
    f106 = [
        P("Conclusion", S_H1),
        Spacer(1, 10),
        P(
            "RAWE provides hands-on exposure to the principles of 'learning by doing' and 'seeing is "
            "believing,' giving students clear direction to think and act independently. It helps us "
            "develop the knowledge, attitude, and skills required to graduate as competent agricultural "
            "professionals and contribute to the holistic development of agriculture."
        ),
        P(
            "This experiential system in agricultural education has strong potential to prepare "
            "skilled agricultural technocrats combining practical expertise with modern management "
            "capacity, building competence and confidence among agriculture graduates and strengthening "
            "agricultural education, research, and extension across the country."
        ),
        Spacer(1, 18),
    ]
    if p106_imgs:
        f106.append(rl_img(p106_imgs[0], max_w=5.2 * inch, max_h=3.4 * inch))
        f106.append(Spacer(1, 6))
    f106.append(P("RAWE Certificate Distribution — 03/08/2026", S_CENTER))
    add_bytes(make_pdf_bytes(f106))

    out.save(OUT_PDF, garbage=4, deflate=True)
    print(f"Saved {OUT_PDF} with {len(out)} pages!")


if __name__ == "__main__":
    main()
