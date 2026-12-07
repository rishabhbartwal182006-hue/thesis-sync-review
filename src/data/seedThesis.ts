import type { WorkspaceState } from '../types';
import { renderSlideSvgDataUrl } from '../utils/pptxProcessor';

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderA4DocSvg(opts: {
  pageNumber: number;
  heading: string;
  subheading?: string;
  lines: string[];
  variant: 'original' | 'polished';
  highlightFixes?: string[];
}): string {
  const isPolished = opts.variant === 'polished';
  const bg = '#ffffff';
  const border = isPolished ? '#10b981' : '#cbd5e1';
  const headerBg = isPolished ? '#ecfdf5' : '#f1f5f9';
  const titleColor = isPolished ? '#065f46' : '#334155';
  const badge = isPolished ? 'v1.1 • AI POLISHED' : 'v1.0 • ORIGINAL DRAFT';
  const badgeFill = isPolished ? '#059669' : '#64748b';

  const bodySvg = opts.lines
    .slice(0, 22)
    .map((line, i) => {
      const y = 215 + i * 30;
      const isIssue =
        !isPolished &&
        opts.highlightFixes?.some((kw) => line.toLowerCase().includes(kw.toLowerCase()));
      const isFixed =
        isPolished &&
        opts.highlightFixes?.some((kw) => line.toLowerCase().includes(kw.toLowerCase()));

      const rect = isIssue
        ? `<rect x="54" y="${y - 19}" width="680" height="25" rx="4" fill="#fee2e2"/>`
        : isFixed
        ? `<rect x="54" y="${y - 19}" width="680" height="25" rx="4" fill="#d1fae5"/>`
        : '';

      return `${rect}<text x="64" y="${y}" font-family="${
        isPolished ? 'Georgia, serif' : 'Arial, sans-serif'
      }" font-size="15.5" fill="#1e293b">${esc(line.slice(0, 78))}</text>`;
    })
    .join('\n  ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1020" viewBox="0 0 794 1020">
  <rect width="794" height="1020" fill="${bg}"/>
  <rect x="16" y="16" width="762" height="988" rx="8" fill="none" stroke="${border}" stroke-width="2"/>
  <rect x="16" y="16" width="762" height="64" rx="8" fill="${headerBg}"/>
  <rect x="54" y="34" width="170" height="26" rx="13" fill="${badgeFill}"/>
  <text x="139" y="51" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="700" fill="#ffffff">${badge}</text>
  <text x="740" y="51" text-anchor="end" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="#475569">Page ${opts.pageNumber} • RAWE &amp; AIA Report</text>
  <text x="397" y="130" text-anchor="middle" font-family="${
    isPolished ? 'Georgia, serif' : 'Arial, sans-serif'
  }" font-size="24" font-weight="700" fill="${titleColor}">${esc(opts.heading)}</text>
  ${
    opts.subheading
      ? `<text x="397" y="162" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="14" fill="#64748b">${esc(
          opts.subheading
        )}</text>`
      : ''
  }
  <line x1="54" y1="180" x2="740" y2="180" stroke="#e2e8f0" stroke-width="1.5"/>
  ${bodySvg}
  <text x="397" y="982" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="#94a3b8">Shri Guru Ram Rai University • School of Agricultural Sciences • Priya (R231021046)</text>
</svg>`;

  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export const INITIAL_WORKSPACE: WorkspaceState = {
  projectTitle: 'RAWE & AIA Thesis Survey Report',
  studentName: 'Priya (Roll No: R231021046)',
  university: 'Shri Guru Ram Rai University, Dehradun',
  advisorName: 'Dr. Suneeta Singh',
  documents: [
    {
      id: 'doc-thesis-pdf',
      title: 'RAWE & AIA Survey Report',
      subtitle: 'B.Sc. (Hons.) Agriculture • VII Semester (PDF)',
      format: 'pdf',
      pageStatuses: {
        1: 'approved',
        2: 'approved',
        3: 'changes-requested',
        4: 'pending',
        5: 'pending',
        6: 'pending',
      },
      versions: [
        {
          id: 'ver-pdf-1',
          versionLabel: 'v1.0',
          createdAt: '2026-12-05T14:30:00Z',
          author: 'Priya (Original Draft)',
          summary: 'Initial 113-page survey report PDF with raw field notes, certificates, and tables.',
          fileName: 'RAWE_Survey_Report_Priya_v1.0.pdf',
          pages: [
            {
              pageNumber: 1,
              title: 'Cover Page — Survey Report',
              imageUrl: renderA4DocSvg({
                pageNumber: 1,
                heading: 'SURVEY REPORT OF RAWE & AIA',
                subheading: 'Shri Guru Ram Rai University • School of Agricultural Sciences',
                variant: 'original',
                highlightFixes: ['singh', 'DECEMBER-2026'],
                lines: [
                  'Shri Guru Ram Rai University',
                  'School of Agricultural Sciences',
                  'SURVEY REPORT OF Rural Agricultural Work Experience (RAWE) &',
                  'Agro-Industrial Attachment (AIA)',
                  'B.Sc. (Hons.) Agriculture, VII Semester',
                  '',
                  'Submitted By: Priya',
                  'Submitted To: Dr. Suneeta singh',
                  '',
                  'B.Sc. (Hons.) Agriculture',
                  'DECEMBER-2026',
                ],
              }),
              text: 'Shri Guru Ram Rai University School of Agricultural Sciences SURVEY REPORT OF Rural Agricultural Work Experience (RAWE) & Agro-Industrial Attachment (AIA) B.Sc. (Hons.) Agriculture, VII Semester Submitted By: Priya Submitted To: Dr. Suneeta singh DECEMBER-2026',
            },
            {
              pageNumber: 2,
              title: 'Acknowledgement',
              imageUrl: renderA4DocSvg({
                pageNumber: 2,
                heading: 'ACK N OW L E DGE ME NT',
                subheading: 'Original spacing & capitalization issues',
                variant: 'original',
                highlightFixes: ['ACK N OW', 'Poultry farming', 'knowledge skills'],
                lines: [
                  'My Rural Agricultural Work Experience at Krishi Vigyan Kendra, Dhakrani Dehradun',
                  'has provided me with a lot of practical experience, under the guidance of Dr. A.K Sharma',
                  'and Dr. A.K. Singh who guided me throughout the training duration regarding all the',
                  'RAWE components viz., Village Attachment, Plant Clinic, field and horticulture crop',
                  'management Poultry farming and village Attachment for socio Economic studies of',
                  'farmers in selected villages. I express my regards to everyone who helped and',
                  'supported me during the entire training duration with their valuable advice and',
                  'knowledge skills.',
                  '',
                  'I am thankful to Dr. PRIYANKA BANKOTI (Dean of School of Agriculture) who guided',
                  'and supervised me in this project.',
                  'I’m immensely grateful to Dr. A.K. Sharma (Head-KVK, Dhakrani Dehradun)...',
                ],
              }),
              text: 'ACK N OW L E DGE ME NT My Rural Agricultural Work Experience at Krishi Vigyan Kendra, Dhakrani Dehradun has provided me with a lot of practical experience, under the guidance of Dr. A.K Sharma and Dr. A.K. Singh who guided me throughout the training duration regarding all the RAWE components viz., Village Attachment, Plant Clinic, field and horticulture crop management Poultry farming and village Attachment for socio Economic studies of farmers in selected villages.',
            },
            {
              pageNumber: 3,
              title: 'Certificate-I & Certificate-II',
              imageUrl: renderA4DocSvg({
                pageNumber: 3,
                heading: 'Certifciate-I & Certifciate-II',
                subheading: 'Typo in heading & missing spaces',
                variant: 'original',
                highlightFixes: ['Certifciate', 'RuralAgricultural', 'partialfulfilment', 'forsubmission'],
                lines: [
                  'Shri Guru Ram Rai University, Dehradun – 248001, Uttarakhand, India',
                  '',
                  'Certifciate-I',
                  'This is to certify that Priya Enrollment No R231021046 performed RuralAgricultural',
                  'Work Experience (RAWE) & Agro Industrial Attachment (AIA) for the partialfulfilment',
                  'of requirement for completion of the degree of Bachelor of Science (Hons.)',
                  'Agriculture under my supervision.',
                  '',
                  'Certifciate-II (Shri Guru Rai Ram University Dehradun)',
                  'This is to certify that Priya Enrollment No. R231021046 performed Rural',
                  'Agricultural Work Experience (RAWE) & Agro IndustrialAttachment (AIA) for the',
                  'partial fulfilment of requirement for completion ofthe degree... allowed forsubmission',
                  'of his/her Rawe report academic year 2026-27.',
                ],
              }),
              text: 'Certifciate-I This is to certify that Priya Enrollment No R231021046 performed RuralAgricultural Work Experience (RAWE) & Agro Industrial Attachment (AIA) for the partialfulfilment of requirement. Certifciate-II Shri Guru Rai Ram University Dehradun allowed forsubmission of his/her Rawe report academic year 2026-27.',
            },
            {
              pageNumber: 4,
              title: 'Executive Summary',
              imageUrl: renderA4DocSvg({
                pageNumber: 4,
                heading: 'Executive Summary',
                subheading: 'KVK Dhakrani & Chharba Village Activities',
                variant: 'original',
                highlightFixes: ['playhouses', 'grab the basic', 'equipment’s'],
                lines: [
                  'The RAWE training and all its activities were completed at KVK Dhakrani Dehradun,',
                  'Uttarakhand under the guidance of the experienced scientists and staff of the KVK.',
                  'For village survey we visited the nearby villages of the Chharba and collected the',
                  'data on Agriculture. The main aim of the activity was to know about the status and',
                  'need and problem of the farmers.',
                  'For Agronomical Intervention activity we were provided with SVT (State Varietal Trial),',
                  'OFT (On Farm Trial), playhouses, fruits orchards, kitchen garden etc.',
                  'In Soil Improvement Intervention we did soil sampling and soil testing... using',
                  'different re-agents and laboratory equipment’s.',
                  'For Animal Production Intervention, we used to visit Dairy Production Unit of the KVK',
                  'premises on regular basis to study the grab the basic knowledge of the livestock.',
                ],
              }),
              text: 'Executive Summary The RAWE training and all its activities were completed at KVK Dhakrani Dehradun. For Agronomical Intervention activity we were provided with SVT, OFT, playhouses, fruits orchards. Using different re-agents and laboratory equipment’s. To study the grab the basic knowledge of the livestock.',
            },
            {
              pageNumber: 5,
              title: 'Preparation of Beejamrit & Jeevamrit',
              imageUrl: renderA4DocSvg({
                pageNumber: 5,
                heading: 'PREAPARATION OF JEEVAMRIT AND BEEJAMRIT',
                subheading: 'Missing word spacing in PDF export',
                variant: 'original',
                highlightFixes: ['PREAPARATION', 'natrual', 'Take5kgoffreshcowdung', 'Take200Lofwater'],
                lines: [
                  '1. BEEJAAMRIT',
                  'Beejamrit is a natural seed treatment solution prepared using cow dung, cow urine,lime.',
                  'Ingredients: Freshcowdung-5kg, Cowurine-5L, Forestsoil-ahandful, Lime-50g, Water-20L',
                  'Procedure:',
                  '• Take5kgoffreshcowdungandtieitinacottoncloth.',
                  '• Soakitinwaterandextracttheliquid',
                  '• Add5Lofcowurine.',
                  '',
                  '2. Jeevamrit',
                  'Jeevamrit is a natrual liquid Biofertilizers prepared from cow dung, cow urine...',
                  'Procedure:',
                  '• Take200Lofwaterinadrum. Add10kgoffreshcowdung. Add2kgofpulsefolur.',
                ],
              }),
              text: 'PREAPARATION OF JEEVAMRIT AND BEEJAMRIT 1. BEEJAAMRIT Take5kgoffreshcowdungandtieitinacottoncloth. Soakitinwaterandextracttheliquid. 2. Jeevamrit is a natrual liquid Biofertilizers. Take200Lofwaterinadrum. Add2kgofpulsefolur.',
            },
            {
              pageNumber: 6,
              title: 'Plant Clinic & Conclusion',
              imageUrl: renderA4DocSvg({
                pageNumber: 6,
                heading: 'Diagnosis of sick Plan & Conclusion',
                subheading: 'Plant Clinic + Final Conclusion',
                variant: 'original',
                highlightFixes: ['sick Plan', 'Conclusio n', 'gratitude out'],
                lines: [
                  'Diagnosis of sick Plan',
                  'Plant disease diagnosis involves identifying the cause of abnormal symptoms on plants.',
                  '1. ObserveSymptoms: LeafSymptoms:Spots,yellowing,curling,ornecrosis.',
                  '2. InspectforSignsofPathogens: FungalDiseases:Powderyorfuzzygrowths,spores.',
                  '',
                  'Conclusio n',
                  'RAWE is an exposure to the principles of "learning by doing" and "Seeing is believing"',
                  'which provide a direction to the student to think and act on their own. It offers a',
                  'direction to us to develop knowledge, attitude and skill to gratitude out as an expert',
                  'and contribute in holistic development of agriculture.',
                ],
              }),
              text: 'Diagnosis of sick Plan 1. ObserveSymptoms: LeafSymptoms:Spots,yellowing,curling,ornecrosis. Conclusio n RAWE is an exposure to the principles of learning by doing and Seeing is believing. Develop knowledge, attitude and skill to gratitude out as an expert.',
            },
          ],
        },
        {
          id: 'ver-pdf-2',
          versionLabel: 'v1.1',
          createdAt: '2026-12-07T18:15:00Z',
          author: 'Rishabh + AI Assistant',
          summary:
            'Fixed spelling & spacing errors (Certificate-I/II, Acknowledgement, Beejamrit/Jeevamrit, Sick Plant, Conclusion) and standardized academic formatting.',
          fileName: 'RAWE_Survey_Report_Priya_v1.1_Polished.pdf',
          pages: [
            {
              pageNumber: 1,
              title: 'Cover Page — Survey Report',
              aiChangesSummary: 'Capitalized Dr. Suneeta Singh, standardized spacing and typography.',
              imageUrl: renderA4DocSvg({
                pageNumber: 1,
                heading: 'SURVEY REPORT OF RAWE & AIA',
                subheading: 'Shri Guru Ram Rai University • School of Agricultural Sciences',
                variant: 'polished',
                highlightFixes: ['Dr. Suneeta Singh', 'December 2026'],
                lines: [
                  'Shri Guru Ram Rai University',
                  'School of Agricultural Sciences',
                  'SURVEY REPORT OF Rural Agricultural Work Experience (RAWE) &',
                  'Agro-Industrial Attachment (AIA)',
                  'B.Sc. (Hons.) Agriculture — VII Semester',
                  '',
                  'Submitted By: Priya (Roll No. R231021046)',
                  'Submitted To: Dr. Suneeta Singh',
                  '',
                  'B.Sc. (Hons.) Agriculture',
                  'December 2026',
                ],
              }),
              text: 'Shri Guru Ram Rai University School of Agricultural Sciences SURVEY REPORT OF Rural Agricultural Work Experience (RAWE) & Agro-Industrial Attachment (AIA) B.Sc. (Hons.) Agriculture — VII Semester Submitted By: Priya (Roll No. R231021046) Submitted To: Dr. Suneeta Singh December 2026',
            },
            {
              pageNumber: 2,
              title: 'Acknowledgement',
              aiChangesSummary: 'Fixed "ACK N OW L E DGE ME NT" spacing, punctuation, and grammar.',
              imageUrl: renderA4DocSvg({
                pageNumber: 2,
                heading: 'ACKNOWLEDGEMENT',
                subheading: 'Cleaned typography, punctuation & academic tone',
                variant: 'polished',
                highlightFixes: ['ACKNOWLEDGEMENT', 'socio-economic', 'knowledge and skills'],
                lines: [
                  'My Rural Agricultural Work Experience at Krishi Vigyan Kendra, Dhakrani, Dehradun',
                  'provided me with invaluable practical experience under the guidance of Dr. A.K. Sharma',
                  'and Dr. A.K. Singh, who mentored me throughout the training across all RAWE',
                  'components: Village Attachment, Plant Clinic, Field and Horticultural Crop',
                  'Management, Poultry Farming, and socio-economic studies of farmers in selected',
                  'villages. I express my sincere gratitude to everyone who supported me throughout the',
                  'training with their valuable advice, knowledge and skills.',
                  '',
                  'I am deeply thankful to Dr. Priyanka Bankoti (Dean, School of Agriculture) for her',
                  'supervision and encouragement.',
                  'I am immensely grateful to Dr. A.K. Sharma (Head, KVK Dhakrani, Dehradun)...',
                ],
              }),
              text: 'ACKNOWLEDGEMENT My Rural Agricultural Work Experience at Krishi Vigyan Kendra, Dhakrani, Dehradun provided me with invaluable practical experience under the guidance of Dr. A.K. Sharma and Dr. A.K. Singh, who mentored me throughout the training across all RAWE components: Village Attachment, Plant Clinic, Field and Horticultural Crop Management, Poultry Farming, and socio-economic studies of farmers in selected villages.',
            },
            {
              pageNumber: 3,
              title: 'Certificate-I & Certificate-II',
              aiChangesSummary:
                'Fixed "Certifciate" -> "Certificate", "Shri Guru Rai Ram" -> "Shri Guru Ram Rai", and merged words.',
              imageUrl: renderA4DocSvg({
                pageNumber: 3,
                heading: 'Certificate-I & Certificate-II',
                subheading: 'Corrected spelling, university name & word spacing',
                variant: 'polished',
                highlightFixes: ['Certificate-I', 'Rural Agricultural', 'partial fulfilment', 'for submission'],
                lines: [
                  'Shri Guru Ram Rai University, Dehradun – 248001, Uttarakhand, India',
                  '',
                  'Certificate-I',
                  'This is to certify that Priya (Enrollment No. R231021046) performed Rural Agricultural',
                  'Work Experience (RAWE) & Agro-Industrial Attachment (AIA) in partial fulfilment',
                  'of the requirements for the degree of Bachelor of Science (Hons.) Agriculture under',
                  'my supervision.',
                  '',
                  'Certificate-II (Shri Guru Ram Rai University, Dehradun)',
                  'This is to certify that Priya (Enrollment No. R231021046) performed Rural',
                  'Agricultural Work Experience (RAWE) & Agro-Industrial Attachment (AIA) in partial',
                  'fulfilment of the requirements for the degree... and is permitted for submission',
                  'of her RAWE report for the academic year 2026–27.',
                ],
              }),
              text: 'Certificate-I This is to certify that Priya (Enrollment No. R231021046) performed Rural Agricultural Work Experience (RAWE) & Agro-Industrial Attachment (AIA) in partial fulfilment of the requirements. Certificate-II Shri Guru Ram Rai University, Dehradun permitted for submission of her RAWE report for the academic year 2026-27.',
            },
            {
              pageNumber: 4,
              title: 'Executive Summary',
              aiChangesSummary:
                'Corrected "playhouses" -> "polyhouses", "equipment’s" -> "equipment", and "study the grab" -> "gain".',
              imageUrl: renderA4DocSvg({
                pageNumber: 4,
                heading: 'Executive Summary',
                subheading: 'KVK Dhakrani & Chharba Village Activities',
                variant: 'polished',
                highlightFixes: ['polyhouses', 'gain practical', 'laboratory equipment'],
                lines: [
                  'The RAWE training and all its associated activities were completed at KVK Dhakrani,',
                  'Dehradun, Uttarakhand under the guidance of experienced scientists and KVK staff.',
                  'For the village survey, we visited nearby villages around Chharba to collect primary',
                  'agricultural data, aiming to assess the current status, needs, and challenges of farmers.',
                  'For Agronomical Interventions, we worked with SVT (State Varietal Trial), OFT (On-Farm',
                  'Trial), polyhouses, fruit orchards, and kitchen gardens.',
                  'In Soil Improvement Interventions, we conducted soil sampling and testing using',
                  'standard chemical reagents and laboratory equipment.',
                  'For Animal Production Interventions, we regularly visited the KVK Dairy Production Unit',
                  'to gain practical knowledge of livestock breeds, feeding, and disease management.',
                ],
              }),
              text: 'Executive Summary The RAWE training and all its associated activities were completed at KVK Dhakrani, Dehradun. For Agronomical Interventions, we worked with SVT, OFT, polyhouses, fruit orchards. Using standard chemical reagents and laboratory equipment. To gain practical knowledge of livestock breeds, feeding, and disease management.',
            },
            {
              pageNumber: 5,
              title: 'Preparation of Beejamrit & Jeevamrit',
              aiChangesSummary:
                'Fixed "PREAPARATION" -> "PREPARATION", "natrual" -> "natural", "pulsefolur" -> "pulse flour", and restored all word spaces.',
              imageUrl: renderA4DocSvg({
                pageNumber: 5,
                heading: 'PREPARATION OF JEEVAMRIT AND BEEJAMRIT',
                subheading: 'Restored word spacing & fixed ingredient spelling',
                variant: 'polished',
                highlightFixes: ['PREPARATION', 'natural', '5 kg of fresh cow dung', '200 L of water'],
                lines: [
                  '1. BEEJAMRIT',
                  'Beejamrit is a natural seed treatment solution prepared using cow dung, cow urine, lime.',
                  'Ingredients: Fresh cow dung (5 kg), Cow urine (5 L), Forest soil (1 handful), Lime (50 g), Water (20 L)',
                  'Procedure:',
                  '• Take 5 kg of fresh cow dung and tie it in a cotton cloth.',
                  '• Soak it in water and extract the liquid.',
                  '• Add 5 L of cow urine and mix thoroughly.',
                  '',
                  '2. JEEVAMRIT',
                  'Jeevamrit is a natural liquid biofertilizer prepared from cow dung, cow urine, jaggery...',
                  'Procedure:',
                  '• Take 200 L of water in a drum. Add 10 kg of fresh cow dung and 2 kg of pulse flour.',
                ],
              }),
              text: 'PREPARATION OF JEEVAMRIT AND BEEJAMRIT 1. BEEJAMRIT Take 5 kg of fresh cow dung and tie it in a cotton cloth. Soak it in water and extract the liquid. 2. JEEVAMRIT is a natural liquid biofertilizer. Take 200 L of water in a drum. Add 2 kg of pulse flour.',
            },
            {
              pageNumber: 6,
              title: 'Plant Clinic & Conclusion',
              aiChangesSummary:
                'Fixed "Diagnosis of sick Plan" -> "Diagnosis of Sick Plants", "Conclusio n" -> "Conclusion", and "gratitude out" -> "graduate".',
              imageUrl: renderA4DocSvg({
                pageNumber: 6,
                heading: 'Diagnosis of Sick Plants & Conclusion',
                subheading: 'Plant Clinic + Final Conclusion',
                variant: 'polished',
                highlightFixes: ['Sick Plants', 'Conclusion', 'graduate'],
                lines: [
                  'Diagnosis of Sick Plants',
                  'Plant disease diagnosis involves identifying the cause of abnormal symptoms on plants.',
                  '1. Observe Symptoms: Leaf symptoms include spots, yellowing, curling, or necrosis.',
                  '2. Inspect for Pathogens: Fungal diseases show powdery or fuzzy growths and spores.',
                  '',
                  'Conclusion',
                  'RAWE provides hands-on exposure to the principles of "learning by doing" and "seeing is',
                  'believing," empowering students to think and act independently. It enables us to',
                  'develop the knowledge, attitude, and skills required to graduate as competent',
                  'agricultural professionals and contribute to holistic agricultural development.',
                ],
              }),
              text: 'Diagnosis of Sick Plants 1. Observe Symptoms: Leaf symptoms include spots, yellowing, curling, or necrosis. Conclusion RAWE provides hands-on exposure to the principles of learning by doing and seeing is believing. Develop the knowledge, attitude, and skills required to graduate as competent agricultural professionals.',
            },
          ],
        },
      ],
    },
    {
      id: 'doc-defense-pptx',
      title: 'RAWE & AIA Defense Presentation',
      subtitle: 'Final Viva & Project Presentation (PPTX)',
      format: 'pptx',
      pageStatuses: {
        1: 'approved',
        2: 'pending',
        3: 'changes-requested',
        4: 'pending',
        5: 'pending',
      },
      versions: [
        {
          id: 'ver-pptx-1',
          versionLabel: 'v1.0',
          createdAt: '2026-12-06T10:00:00Z',
          author: 'Priya (Initial Slides)',
          summary: 'First 5-slide outline covering title, KVK Dhakrani, Sabhawala survey, Plant Clinic, and AIA.',
          fileName: 'RAWE_Defense_Presentation_v1.0.pptx',
          pages: [
            {
              pageNumber: 1,
              title: 'RAWE & AIA Survey Report Presentation',
              imageUrl: renderSlideSvgDataUrl(
                1,
                5,
                'RAWE & AIA Survey Report',
                [
                  'Shri Guru Ram Rai University, Dehradun',
                  'Submitted By: Priya (R231021046)',
                  'Submitted To: Dr. Suneeta singh',
                  'Training Center: KVK Dhakrani, Dehradun',
                ],
                'original'
              ),
              text: 'RAWE & AIA Survey Report\nShri Guru Ram Rai University, Dehradun\nSubmitted By: Priya (R231021046)\nSubmitted To: Dr. Suneeta singh\nTraining Center: KVK Dhakrani, Dehradun',
            },
            {
              pageNumber: 2,
              title: 'KVK Dhakrani & Orientation',
              imageUrl: renderSlideSvgDataUrl(
                2,
                5,
                'KVK Dhakrani Overview',
                [
                  'Located in Herbertpur, Dehradun (Est. Dec 2004)',
                  'Established by GBPUAT Pantnagar & ICAR',
                  'Activities: SVT, OFT, polyhouse, orchard management',
                  'Orientation by Dr. A.K. Sharma & Dr. A.K. Singh',
                ],
                'original'
              ),
              text: 'KVK Dhakrani Overview\nLocated in Herbertpur, Dehradun (Est. Dec 2004)\nEstablished by GBPUAT Pantnagar & ICAR\nActivities: SVT, OFT, polyhouse, orchard management\nOrientation by Dr. A.K. Sharma & Dr. A.K. Singh',
            },
            {
              pageNumber: 3,
              title: 'Village Survey — Sabhawala',
              imageUrl: renderSlideSvgDataUrl(
                3,
                5,
                'Village Survey: Sabhawala (Vikasnagar)',
                [
                  'Total Population: 5,787 | Houses: 1,109 | Area: 558 ha',
                  'Host Farmers: Krishan, Saroj, Rangilal, Bhrampal, Riyazul',
                  'Major Crops: Paddy, Finger Millet (Mandua VL-379), Wheat',
                  'Key Issues: Wild animals, scattered land, rainfed irrigation',
                ],
                'original'
              ),
              text: 'Village Survey: Sabhawala (Vikasnagar)\nTotal Population: 5,787 | Houses: 1,109 | Area: 558 ha\nHost Farmers: Krishan, Saroj, Rangilal, Bhrampal, Riyazul\nMajor Crops: Paddy, Finger Millet (Mandua VL-379), Wheat\nKey Issues: Wild animals, scattered land, rainfed irrigation',
            },
            {
              pageNumber: 4,
              title: 'Plant Clinic & Soil Testing',
              imageUrl: renderSlideSvgDataUrl(
                4,
                5,
                'Plant Health Clinic & Soil Testing',
                [
                  'Sample 1: Blister beetle on Okra/Cucumber (40% damage)',
                  'Sample 2: Black spot of Rose (Diplocarpon rosae)',
                  'Sample 3: Mealy bug on Okra/Tomato (25-30% damage)',
                  'Sample 5: Blossom end rot in Tomato (Ca deficiency)',
                ],
                'original'
              ),
              text: 'Plant Health Clinic & Soil Testing\nSample 1: Blister beetle on Okra/Cucumber (40% damage)\nSample 2: Black spot of Rose (Diplocarpon rosae)\nSample 3: Mealy bug on Okra/Tomato (25-30% damage)\nSample 5: Blossom end rot in Tomato (Ca deficiency)',
            },
            {
              pageNumber: 5,
              title: 'AIA — Hogar India Agro & Nursery',
              imageUrl: renderSlideSvgDataUrl(
                5,
                5,
                'Agro-Industrial Attachment (AIA)',
                [
                  '21 Days at Hogar India Agro LLP (Aug 2026)',
                  'Products: Bay Leaf Green Tea, Honey, Mushroom Pickle',
                  '25 Days at Rajeshwari Nursery (Oct-Nov 2026)',
                  'Conclusion: Learning by doing & Seeing is believing',
                ],
                'original'
              ),
              text: 'Agro-Industrial Attachment (AIA)\n21 Days at Hogar India Agro LLP (Aug 2026)\nProducts: Bay Leaf Green Tea, Honey, Mushroom Pickle\n25 Days at Rajeshwari Nursery (Oct-Nov 2026)\nConclusion: Learning by doing & Seeing is believing',
            },
          ],
        },
        {
          id: 'ver-pptx-2',
          versionLabel: 'v1.1',
          createdAt: '2026-12-07T20:00:00Z',
          author: 'Rishabh + AI Assistant',
          summary: 'Upgraded slide visual theme, added quantitative yield & B:C ratio metrics, and standardized advisor title.',
          fileName: 'RAWE_Defense_Presentation_v1.1_Polished.pptx',
          pages: [
            {
              pageNumber: 1,
              title: 'RAWE & AIA Survey Report Presentation',
              aiChangesSummary: 'Updated dark academic theme, capitalized Dr. Suneeta Singh, added degree & semester.',
              imageUrl: renderSlideSvgDataUrl(
                1,
                5,
                'RAWE & AIA Survey Report',
                [
                  'Shri Guru Ram Rai University • School of Agricultural Sciences',
                  'B.Sc. (Hons.) Agriculture — VII Semester (2026–27)',
                  'Presented By: Priya (Enrollment No: R231021046)',
                  'Advisor: Dr. Suneeta Singh | Dean: Dr. Priyanka Bankoti',
                ],
                'polished'
              ),
              text: 'RAWE & AIA Survey Report\nShri Guru Ram Rai University • School of Agricultural Sciences\nB.Sc. (Hons.) Agriculture — VII Semester (2026–27)\nPresented By: Priya (Enrollment No: R231021046)\nAdvisor: Dr. Suneeta Singh | Dean: Dr. Priyanka Bankoti',
            },
            {
              pageNumber: 2,
              title: 'KVK Dhakrani & Orientation',
              aiChangesSummary: 'Added district agro-climatic stats (3,088 sq km, 640 m altitude) and Azolla/Jeevamrit highlights.',
              imageUrl: renderSlideSvgDataUrl(
                2,
                5,
                'KVK Dhakrani — Training & Demonstrations',
                [
                  'Established Dec 2004 by GBPUAT Pantnagar & ICAR (Herbertpur)',
                  'Dehradun District: 3,088 sq km | 640 m altitude | 1,150 mm rainfall',
                  'Field Modules: SVT, OFT, High-Density Guava/Mango Orchards',
                  'Bio-inputs: Beejamrit, Jeevamrit & Azolla ("Green Gold", 25–35% protein)',
                ],
                'polished'
              ),
              text: 'KVK Dhakrani — Training & Demonstrations\nEstablished Dec 2004 by GBPUAT Pantnagar & ICAR (Herbertpur)\nDehradun District: 3,088 sq km | 640 m altitude | 1,150 mm rainfall\nField Modules: SVT, OFT, High-Density Guava/Mango Orchards\nBio-inputs: Beejamrit, Jeevamrit & Azolla ("Green Gold", 25–35% protein)',
            },
            {
              pageNumber: 3,
              title: 'Village Survey — Sabhawala',
              aiChangesSummary: 'Added Benefit-Cost ratios and net income metrics from host farmer tables.',
              imageUrl: renderSlideSvgDataUrl(
                3,
                5,
                'Village Survey: Sabhawala (Vikasnagar)',
                [
                  'Demography: 5,787 Population | 1,109 Households | 558 ha Area',
                  '5 Host Farmers Surveyed: Krishan, Saroj, Rangilal, Bhrampal, Riyazul',
                  'Crop Economics: Paddy Net Income ₹1,13,000/ha (B:C 2.26) | Maize B:C 1.4',
                  'Action Plan: Rainwater harvesting, solar fencing & skill-oriented training',
                ],
                'polished'
              ),
              text: 'Village Survey: Sabhawala (Vikasnagar)\nDemography: 5,787 Population | 1,109 Households | 558 ha Area\n5 Host Farmers Surveyed: Krishan, Saroj, Rangilal, Bhrampal, Riyazul\nCrop Economics: Paddy Net Income ₹1,13,000/ha (B:C 2.26) | Maize B:C 1.4\nAction Plan: Rainwater harvesting, solar fencing & skill-oriented training',
            },
            {
              pageNumber: 4,
              title: 'Plant Clinic & Soil Testing',
              aiChangesSummary: 'Added exact chemical recommendations & micronutrient table summary.',
              imageUrl: renderSlideSvgDataUrl(
                4,
                5,
                'Plant Health Clinic & Soil Diagnostics',
                [
                  'Sample 1 (Okra): Blister Beetle — Indoxacarb 15.8% SC @ 333 ml/ha',
                  'Sample 2 (Rose): Black Spot (Diplocarpon rosae) — Fungicide + sanitation',
                  'Sample 3 (Tomato): Mealy Bug — Imidacloprid 80.5 SC @ 0.6 ml/L',
                  'Soil Recommendations: Zinc Sulphate 25 kg/ha, Gypsum, Boron & 5 t/ha FYM',
                ],
                'polished'
              ),
              text: 'Plant Health Clinic & Soil Diagnostics\nSample 1 (Okra): Blister Beetle — Indoxacarb 15.8% SC @ 333 ml/ha\nSample 2 (Rose): Black Spot (Diplocarpon rosae) — Fungicide + sanitation\nSample 3 (Tomato): Mealy Bug — Imidacloprid 80.5 SC @ 0.6 ml/L\nSoil Recommendations: Zinc Sulphate 25 kg/ha, Gypsum, Boron & 5 t/ha FYM',
            },
            {
              pageNumber: 5,
              title: 'AIA — Hogar India Agro & Nursery',
              aiChangesSummary: 'Added vermicompost earthworm species and packaging/labelling workflow.',
              imageUrl: renderSlideSvgDataUrl(
                5,
                5,
                'Agro-Industrial Attachment & Conclusion',
                [
                  'Hogar India Agro LLP (21 Days): Bay Leaf Green Tea, Honey & Mushroom Pickle',
                  'Vermicomposting: Eisenia fetida & Eudrilus eugeniae production beds',
                  'Rajeshwari Nursery (25 Days): Nursery production & management (Dehradun)',
                  'Outcome: Practical competence in sustainable agriculture & agri-business',
                ],
                'polished'
              ),
              text: 'Agro-Industrial Attachment & Conclusion\nHogar India Agro LLP (21 Days): Bay Leaf Green Tea, Honey & Mushroom Pickle\nVermicomposting: Eisenia fetida & Eudrilus eugeniae production beds\nRajeshwari Nursery (25 Days): Nursery production & management (Dehradun)\nOutcome: Practical competence in sustainable agriculture & agri-business',
            },
          ],
        },
      ],
    },
  ],
  comments: [
    {
      id: 'cmt-1',
      docId: 'doc-thesis-pdf',
      versionId: 'ver-pdf-2',
      pageNumber: 3,
      x: 42,
      y: 34,
      author: 'Priya',
      role: 'reviewer',
      category: 'correction',
      status: 'open',
      text: 'Please also check Certificate-II date format on the final printed PDF — my academic year is 2023–27 in Certificate-I and 2026–27 in Certificate-II, should both say 2026–27?',
      createdAt: '2026-12-07T19:10:00Z',
    },
    {
      id: 'cmt-2',
      docId: 'doc-thesis-pdf',
      versionId: 'ver-pdf-2',
      pageNumber: 2,
      x: 50,
      y: 22,
      author: 'Priya',
      role: 'reviewer',
      category: 'approved',
      status: 'resolved',
      resolvedInVersion: 'v1.1',
      editorReply: 'Fixed spacing in ACKNOWLEDGEMENT and corrected grammar.',
      text: 'The acknowledgement looks much cleaner now! Approved.',
      createdAt: '2026-12-07T19:15:00Z',
    },
    {
      id: 'cmt-3',
      docId: 'doc-defense-pptx',
      versionId: 'ver-pptx-2',
      pageNumber: 3,
      x: 60,
      y: 58,
      author: 'Priya',
      role: 'reviewer',
      category: 'content',
      status: 'open',
      text: 'Can we add a small bar chart comparing Paddy vs Finger Millet net income on Slide 3?',
      createdAt: '2026-12-07T20:30:00Z',
    },
  ],
};
