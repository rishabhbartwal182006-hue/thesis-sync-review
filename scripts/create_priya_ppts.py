import json
import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "ppt")
os.makedirs(OUT_DIR, exist_ok=True)


def build_deck(filename: str, slides_data: list[dict], dark_theme: bool) -> str:
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    bg_color = RGBColor(15, 23, 42) if dark_theme else RGBColor(248, 250, 252)
    title_color = RGBColor(56, 189, 248) if dark_theme else RGBColor(30, 41, 59)
    text_color = RGBColor(226, 232, 240) if dark_theme else RGBColor(51, 65, 85)
    accent_color = RGBColor(16, 185, 129) if dark_theme else RGBColor(100, 116, 139)

    for idx, item in enumerate(slides_data, start=1):
        slide = prs.slides.add_slide(blank_layout)
        bg = slide.background
        fill = bg.fill
        fill.solid()
        fill.fore_color.rgb = bg_color

        # Title
        tb = slide.shapes.add_textbox(Inches(0.8), Inches(0.6), Inches(11.7), Inches(1.1))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = item["title"]
        p.font.size = Pt(32)
        p.font.bold = True
        p.font.color.rgb = title_color

        # Subtitle / tag
        sub_tb = slide.shapes.add_textbox(Inches(0.8), Inches(1.55), Inches(11.7), Inches(0.45))
        sub_tf = sub_tb.text_frame
        sub_p = sub_tf.paragraphs[0]
        sub_p.text = item.get("subtitle", f"Slide {idx} of {len(slides_data)}")
        sub_p.font.size = Pt(15)
        sub_p.font.bold = True
        sub_p.font.color.rgb = accent_color

        # Body bullets
        body_tb = slide.shapes.add_textbox(Inches(0.8), Inches(2.2), Inches(11.7), Inches(4.7))
        body_tf = body_tb.text_frame
        body_tf.word_wrap = True
        for b_idx, bullet in enumerate(item["bullets"]):
            bp = body_tf.paragraphs[0] if b_idx == 0 else body_tf.add_paragraph()
            bp.text = f"• {bullet}"
            bp.font.size = Pt(20)
            bp.font.color.rgb = text_color
            bp.space_after = Pt(14)

    out_path = os.path.join(OUT_DIR, filename)
    prs.save(out_path)
    return out_path


V1_SLIDES = [
    {
        "title": "RAWE & AIA Survey Report",
        "subtitle": "Shri Guru Ram Rai University • Dehradun",
        "bullets": [
            "Course: B.Sc. (Hons.) Agriculture, VII Semester",
            "Submitted By: Priya (Roll No: R231021046)",
            "Submitted To: Dr. Suneeta singh",
            "Training Center: Krishi Vigyan Kendra (KVK), Dhakrani, Dehradun",
            "Session: December 2026",
        ],
    },
    {
        "title": "Acknowledgement & Certificates",
        "subtitle": "Guidance & Institutional Support",
        "bullets": [
            "Dean: Dr. Priyanka Bankoti (School of Agricultural Sciences)",
            "Head KVK Dhakrani: Dr. A.K. Sharma | Animal Nutrition: Dr. A.K. Singh",
            "RAWE Mentor: Dr. Suneeta Singh | Coordinator: Dr. Tanuja Verma",
            "Certificates completed for KVK Dhakrani, Hogar India Agro LLP & Rajeshwari Nursery",
        ],
    },
    {
        "title": "Introduction to KVK Dhakrani & Dehradun",
        "subtitle": "Agro-Climatic Profile",
        "bullets": [
            "Established in Dec 2004 by GBPUAT Pantnagar & ICAR at Herbertpur, Dehradun",
            "District Area: 3,088 sq km | Altitude: 640 m | Annual Rainfall: 1,150 mm",
            "56.8% hill region & 43.2% plains; >75% population dependent on agriculture",
            "Focus: SVT, OFT, polyhouse cultivation, orchard management & farmer training",
        ],
    },
    {
        "title": "Bio-Inputs: Beejamrit, Jeevamrit & Azolla",
        "subtitle": "Natural Farming Practices",
        "bullets": [
            "Beejamrit: Natural seed treatment (cow dung 5 kg, urine 5 L, lime 50 g, forest soil, water 20 L)",
            "Jeevamrit: Liquid biofertilizer (cow dung 10 kg, urine 10 L, jaggery 2 kg, pulse flour 2 kg, 200 L water)",
            "Azolla ('Green Gold'): 25-35% protein aquatic fern, doubles biomass in 3-5 days",
            "Used as livestock feed, paddy biofertilizer & weed suppressor",
        ],
    },
    {
        "title": "KVK Mother Orchards & Crop Cafeteria",
        "subtitle": "Field Exposure (July 2026)",
        "bullets": [
            "Guava Mother Orchard: 20 varieties, 400 plants, 3x3 m HDP (planted 31.07.2021)",
            "Mango Mother Orchard: 12 varieties (Ambika, Pusa Arunika, Mallika, Amrapali), 5x5 m",
            "Temperate Orchard: Peach (160), Plum (60), Apple & Pear (80) | Litchi: 1.20 ha",
            "Crop Cafeteria: Kharif (Corn, Paddy, Urad, Moong, Cowpea) & Rabi (Wheat, Mustard, Lentils, Peas)",
        ],
    },
    {
        "title": "Village Survey — Sabhawala (Vikasnagar)",
        "subtitle": "Socio-Economic & Farm Assessment",
        "bullets": [
            "Demography: Population 5,787 | Households 1,109 | Geographical Area 558 ha",
            "5 Host Farmers Surveyed: Krishan, Saroj, Rangilal, Bhrampal, Riyazul",
            "Major Crops: Paddy, Finger Millet (Mandua VL-379/382), Barnyard Millet, Maize, Wheat",
            "Key Constraints: Rainfed irrigation, wild animals, scattered land & lack of mechanization",
        ],
    },
    {
        "title": "Host Farmer Economics (Sabhawala)",
        "subtitle": "Yield & Benefit-Cost Analysis",
        "bullets": [
            "Krishan: Paddy Net Income ₹1,13,000/ha (B:C 2.26) | Finger Millet Net ₹36,920/ha",
            "Saroj: Paddy Net Income ₹2,17,000/ha | Madira Net ₹22,500/ha (B:C 0.56)",
            "Rangilal: Paddy Net Income ₹35,000/ha (B:C 1.09) | Finger Millet Net ₹30,000/ha",
            "Bhrampal: Paddy Net ₹34,599/ha (B:C 1.09) | Maize Net ₹35,000/ha (B:C 1.4)",
        ],
    },
    {
        "title": "Soil Improvement & Plant Health Clinic",
        "subtitle": "Diagnostics & Recommendations",
        "bullets": [
            "Soil Testing: Sandy loam soil; FYM + Urea/DAP; Zinc Sulphate 25 kg/ha & Boron recommended",
            "Sample 1 (Okra/Cucumber): Blister Beetle (Mylabris phalarata) — Indoxacarb 15.8% SC",
            "Sample 2 (Rose): Black Spot (Diplocarpon rosae) — Fungicide & sanitation",
            "Sample 3 (Okra/Tomato): Mealy Bug (Ferrisia virgata) — Imidacloprid 80.5 SC",
            "Sample 5 (Tomato): Blossom End Rot (Calcium deficiency) — Ca fertilizer + timely irrigation",
        ],
    },
    {
        "title": "Agro-Industrial Attachment (AIA) & Nursery",
        "subtitle": "Hogar India Agro LLP & Rajeshwari Nursery",
        "bullets": [
            "Hogar India Agro LLP (21 Days, Aug 2026): Bay Leaf Green Tea, Honey & Mushroom Pickle",
            "Hands-on packaging, weighing, sealing, labelling & marketing of value-added products",
            "Vermicomposting: Eisenia fetida & Eudrilus eugeniae production beds",
            "Rajeshwari Nursery (25 Days, Oct-Nov 2026): Nursery production & management",
        ],
    },
    {
        "title": "Extension Activities & Conclusion",
        "subtitle": "Learning by Doing & Seeing is Believing",
        "bullets": [
            "NICRA Project Study: LDPE water tanks, Napier grass (Telangana 1) & climate-resilient crops",
            "Social Service: Tree plantation drive at Atten Bagh & Harela Utsav Moringa/Bamboo drive",
            "Developed practical competence in agronomy, plant protection, dairy & agri-business",
            "Thank You!",
        ],
    },
]

V1_1_SLIDES = [
    {
        "title": "RAWE & AIA Survey Report — Final Defense",
        "subtitle": "Shri Guru Ram Rai University • School of Agricultural Sciences",
        "bullets": [
            "Degree: B.Sc. (Hons.) Agriculture — VII Semester (Academic Year 2026–27)",
            "Presented By: Priya (Enrollment No: R231021046)",
            "Advisor: Dr. Suneeta Singh | Dean: Dr. Priyanka Bankoti",
            "Host Institute: Krishi Vigyan Kendra (KVK), Dhakrani, Dehradun (Uttarakhand)",
        ],
    },
    {
        "title": "Acknowledgements & Institutional Mentorship",
        "subtitle": "KVK Dhakrani & SGRR University Faculty",
        "bullets": [
            "Dr. Priyanka Bankoti — Dean, School of Agricultural Sciences, SGRRU",
            "Dr. A.K. Sharma — Head, KVK Dhakrani & Horticulture Specialist",
            "Dr. A.K. Singh — Animal Nutrition Specialist | Dr. D.K. Chaurasiya — Farm Manager",
            "Dr. Suneeta Singh (RAWE Mentor) & Dr. Tanuja Verma (RAWE Coordinator)",
        ],
    },
    {
        "title": "KVK Dhakrani & Dehradun Agro-Climatic Profile",
        "subtitle": "Established Dec 2004 by GBPUAT Pantnagar & ICAR",
        "bullets": [
            "Location: Herbertpur, Dehradun | Area: 3,088 sq km | Altitude: 640 m | Rainfall: 1,150 mm/yr",
            "Land Distribution: 56.8% Hill Regions & 43.2% Plains; >75% population in agriculture",
            "Core Mandate: State Varietal Trials (SVT), On-Farm Trials (OFT) & Frontline Demonstrations",
            "Methodology: 'Learning by Seeing' & 'Learning by Doing' across 6 RAWE modules",
        ],
    },
    {
        "title": "Natural Farming & Bio-Input Preparation",
        "subtitle": "Beejamrit, Jeevamrit & Azolla ('Green Gold')",
        "bullets": [
            "Beejamrit (Seed Treatment): 5 kg cow dung, 5 L cow urine, 50 g lime, forest soil & 20 L water",
            "Jeevamrit (Biofertilizer): 10 kg cow dung, 10 L urine, 2 kg jaggery, 2 kg pulse flour in 200 L water (48 hr)",
            "Azolla Cultivation: 25–35% protein aquatic fern; doubles biomass in 3–5 days (pH 5.5–7.0)",
            "Impact: Reduces chemical fertilizer dependency, suppresses paddy weeds & boosts livestock protein",
        ],
    },
    {
        "title": "Horticultural Orchards & Crop Cafeteria",
        "subtitle": "High-Density Planting (HDP) Demonstrations",
        "bullets": [
            "Guava Mother Orchard: 20 varieties (L-49, Lalit, VNR-7, Taiwan Pink), 400 plants @ 3×3 m HDP",
            "Mango Mother Orchard: 12 varieties (Ambika, Pusa Arunika, Mallika, Amrapali) @ 5×5 m HDP",
            "Temperate & Litchi Blocks: Peach (160), Plum (60), Apple/Pear (80) & Rose-Scented Litchi (1.20 ha)",
            "Crop Cafeteria: Kharif (Maize, Paddy, Urad, Moong, Cowpea) & Rabi (Wheat, Mustard, Lentil, Pea)",
        ],
    },
    {
        "title": "Village Survey — Sabhawala (Vikasnagar)",
        "subtitle": "Primary Socio-Economic Assessment of 5 Host Farmers",
        "bullets": [
            "Village Profile: 5,787 Population | 1,109 Households | 558 ha Geographical Area",
            "Host Farmers: Krishan, Saroj, Rangilal, Bhrampal & Riyazul (Sandy Loam soil, pH-balanced)",
            "Key Crops: Paddy, Mandua (VL-379 & VL-382), Barnyard Millet, Horse Gram, Arhar & Wheat",
            "Action Plan: Rainwater harvesting, solar electric fencing (wild animals) & farm mechanization",
        ],
    },
    {
        "title": "Crop Economics & Benefit-Cost Comparison",
        "subtitle": "Estimated Value of Produce (₹ / ha) in Sabhawala",
        "bullets": [
            "Paddy (Krishan): Expenditure ₹50,000 | Gross ₹1,65,000 | Net ₹1,13,000/ha (B:C = 2.26)",
            "Paddy (Saroj): Expenditure ₹25,000 | Gross ₹2,42,000 | Net ₹2,17,000/ha (B:C = 8.68)",
            "Finger Millet (Mandua): Expenditure ₹40,000 | Gross ₹76,920 | Net ₹36,920/ha (B:C = 0.92)",
            "Maize (Bhrampal): Expenditure ₹25,000 | Gross ₹60,000 | Net ₹35,000/ha (B:C = 1.40)",
        ],
    },
    {
        "title": "Soil Health Testing & Plant Clinic Cases",
        "subtitle": "Field Diagnostics & Targeted Management",
        "bullets": [
            "Soil Micronutrients: Gypsum (18% S), Zinc Sulphate (25 kg/ha), Borax (10% B) & 5 t/ha FYM",
            "Case 1 (Okra/Cucumber): Blister Beetle (40% damage) → Hand picking + Indoxacarb 15.8% SC @ 333 ml/ha",
            "Case 2 (Rose): Black Spot (Diplocarpon rosae, 5% damage) → Diseased leaf removal + Fungicide",
            "Case 3 (Okra/Tomato): Mealy Bug (Ferrisia virgata, 25–30%) → Imidacloprid 80.5 SC @ 0.6 ml/L",
            "Case 5 (Tomato): Blossom End Rot (Ca deficiency) → Calcium fertilizer + regular irrigation",
        ],
    },
    {
        "title": "Agro-Industrial Attachment (AIA) & Nursery",
        "subtitle": "Value Addition, Packaging & Nursery Management",
        "bullets": [
            "Hogar India Agro LLP (21 Days): Processing & labelling of Bay Leaf Green Tea, Honey & Mushroom Pickle",
            "Quality Control: Weighing, batch-coding, airtight sealing & retail-ready packaging",
            "Vermicomposting Unit: Rearing Eisenia fetida & Eudrilus eugeniae for organic nutrient cycling",
            "Rajeshwari Nursery (25 Days): Propagation, potting media & commercial nursery management",
        ],
    },
    {
        "title": "Extension Impact (NICRA) & Conclusion",
        "subtitle": "Bridging Lab Research to Rural Farmers",
        "bullets": [
            "NICRA Project: LDPE runoff-harvesting tanks, Napier Grass (Telangana 1) & climate-resilient Arhar",
            "Community Drives: Atten Bagh tree plantation & Harela Utsav Moringa/Bamboo plantation",
            "Key Takeaway: Integrated practical skills in crop production, plant clinic, dairy & agri-entrepreneurship",
            "Thank You — Questions & Discussion",
        ],
    },
]

build_deck("Priya_RAWE_AIA_v1.0.pptx", V1_SLIDES, dark_theme=False)
build_deck("Priya_RAWE_AIA_v1.1.pptx", V1_1_SLIDES, dark_theme=True)

manifest = {
    "projectTitle": "Priya — RAWE & AIA Defense Presentation (PPTX)",
    "studentName": "Priya (Roll No: R231021046)",
    "university": "Shri Guru Ram Rai University, Dehradun",
    "advisorName": "Dr. Suneeta Singh",
    "versions": [
        {
            "id": "ver-v1-0",
            "versionLabel": "v1.0",
            "createdAt": "2026-12-06T10:00:00Z",
            "author": "Priya (Original Draft)",
            "summary": "Initial 10-slide presentation from RAWE & AIA Survey Report.",
            "fileName": "Priya_RAWE_AIA_v1.0.pptx",
            "url": "./ppt/Priya_RAWE_AIA_v1.0.pptx",
        },
        {
            "id": "ver-v1-1",
            "versionLabel": "v1.1",
            "createdAt": "2026-12-07T23:20:00Z",
            "author": "Rishabh + AI Assistant",
            "summary": "Polished typography, standardized faculty titles, added quantitative crop B:C ratios, Plant Clinic dosages, and dark academic theme.",
            "fileName": "Priya_RAWE_AIA_v1.1.pptx",
            "url": "./ppt/Priya_RAWE_AIA_v1.1.pptx",
        },
    ],
}

with open(os.path.join(OUT_DIR, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2)

print("Generated PPTX files and manifest.json successfully!")
