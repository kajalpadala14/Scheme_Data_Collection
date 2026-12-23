import type { Block, GramPanchayat, Scheme, SchemeField } from '../types/portal';

export interface MonitoringEvaluationParameter {
  key: string;
  label_hi: string;
  label_en: string;
}

export const MONITORING_EVALUATION_PARAMETERS: MonitoringEvaluationParameter[] = [
  {
    key: 'work_progress_evaluation',
    label_hi: 'कार्य प्रगति मूल्यांकन (भौतिक सत्यापन)',
    label_en: 'Work Progress Evaluation (Physical Verification)',
  },
  {
    key: 'quality_evaluation',
    label_hi: 'गुणवत्ता मूल्यांकन (तकनीकी एवं गुणवत्ता परीक्षण)',
    label_en: 'Quality Evaluation (Technical & Quality Testing)',
  },
  {
    key: 'final_evaluation',
    label_hi: 'अंतिम मूल्यांकन (कार्य पूर्णता एवं अंतिम सत्यापन)',
    label_en: 'Final Evaluation (Work Completion & Final Verification)',
  },
];

const DEFAULT_FIELDS = (schemeId: string): SchemeField[] => [
  {
    id: `${schemeId}-f2`,
    field_key: 'admin_sanction_no',
    label_en: 'Administrative Approval No.',
    label_hi: 'प्रशासनिक स्वीकृति क्रमांक',
    field_type: 'text',
    options: [],
    required: true,
    order_index: 1,
    section_en: 'Work Identification & Approval',
  },
  {
    id: `${schemeId}-f2b`,
    field_key: 'admin_sanction_date',
    label_en: 'Administrative Approval Date',
    label_hi: 'प्रशासनिक स्वीकृति दिनांक',
    field_type: 'date',
    options: [],
    required: true,
    order_index: 2,
    section_en: 'Work Identification & Approval',
  },
  {
    id: `${schemeId}-f3`,
    field_key: 'work_start_date',
    label_en: 'Work Start Date',
    label_hi: 'कार्य प्रारंभ करने की तिथि',
    field_type: 'date',
    options: [],
    required: false,
    order_index: 3,
    section_en: 'Execution & Progress Details',
  },
  {
    id: `${schemeId}-f4`,
    field_key: 'physical_progress_15_days',
    label_en: 'Physical Progress in Last 15 Days (Yes/No)',
    label_hi: 'पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं)',
    field_type: 'radio',
    options: ['हाँ (Yes)', 'नहीं (No)'],
    required: true,
    order_index: 4,
    section_en: 'Execution & Progress Details',
  },
  {
    id: `${schemeId}-f5`,
    field_key: 'delay_reason',
    label_en: 'Exact Reason for No Progress / Delay',
    label_hi: 'प्रगति नहीं होने/विलंब का सटीक कारण',
    field_type: 'textarea',
    options: [],
    required: false,
    order_index: 5,
    section_en: 'Execution & Progress Details',
  },
  {
    id: `${schemeId}-f6`,
    field_key: 'required_action_officer',
    label_en: 'Required Action / Responsible Officer',
    label_hi: 'आवश्यक कार्यवाही/जिम्मेदार अधिकारी',
    field_type: 'text',
    options: [],
    required: false,
    order_index: 6,
    section_en: 'Action & Completion Target',
  },
  {
    id: `${schemeId}-f7`,
    field_key: 'target_completion_date',
    label_en: 'Target Date of Completion',
    label_hi: 'पूर्णता की लक्ष्य तिथि',
    field_type: 'date',
    options: [],
    required: false,
    order_index: 7,
    section_en: 'Action & Completion Target',
  },
  ...MONITORING_EVALUATION_PARAMETERS.map((param, idx) => ({
    id: `${schemeId}-f${8 + idx}`,
    field_key: param.key,
    label_en: param.label_en,
    label_hi: param.label_hi,
    field_type: 'textarea' as const,
    options: [],
    required: false,
    order_index: 8 + idx,
    section_en: 'Work Monitoring & Evaluation',
  })),
];

export const DANTEWADA_SCHEMES: Scheme[] = [
  {
    id: 'SCH-01',
    code: 'Scheme 01',
    name: 'अटल डिजिटल सुविधा केंद्र',
    description: 'अटल डिजिटल सुविधा केंद्र निर्माण एवं कार्य प्रगति निगरानी मॉड्यूल।',
    color: '#1d4ed8',
    is_active: true,
    fields: DEFAULT_FIELDS('SCH-01'),
  },
  {
    id: 'SCH-02',
    code: 'Scheme 02',
    name: 'नवीन ग्राम पंचायत भवन',
    description: 'नवीन ग्राम पंचायत भवन निर्माण एवं प्रगति निगरानी मॉड्यूल।',
    color: '#0f766e',
    is_active: true,
    fields: DEFAULT_FIELDS('SCH-02'),
  },
  {
    id: 'SCH-03',
    code: 'Scheme 03',
    name: 'महतारी सदन',
    description: 'महतारी सदन निर्माण एवं कार्य प्रगति निगरानी मॉड्यूल।',
    color: '#7c3aed',
    is_active: true,
    fields: DEFAULT_FIELDS('SCH-03'),
  },
  {
    id: 'SCH-04',
    code: 'Scheme 04',
    name: 'मुख्यमंत्री समग्र ग्रामीण विकास योजना',
    description: 'मुख्यमंत्री समग्र ग्रामीण विकास योजना के अंतर्गत स्वीकृत कार्यों की निगरानी।',
    color: '#b45309',
    is_active: true,
    fields: DEFAULT_FIELDS('SCH-04'),
  },
  {
    id: 'SCH-05',
    code: 'Scheme 05',
    name: 'क्षमता विकास योजना',
    description: 'क्षमता विकास योजना के अंतर्गत गतिविधियों एवं कार्यों की प्रगति निगरानी।',
    color: '#be123c',
    is_active: true,
    fields: DEFAULT_FIELDS('SCH-05'),
  },
  {
    id: 'SCH-06',
    code: 'Scheme 06',
    name: 'जिला पंचायत विकास निधि',
    description: 'जिला पंचायत विकास निधि (RGSA एवं गौण खनिज योजना सहित) के अंतर्गत स्वीकृत एवं प्रगतिरत कार्यों की निगरानी।',
    color: '#0369a1',
    is_active: true,
    fields: [
      {
        id: 'SCH-06-f1',
        field_key: 'sub_scheme',
        label_en: 'Sub-Scheme / Funding Head',
        label_hi: 'उप-योजना / मद',
        field_type: 'select',
        options: ['RGSA', 'गौण खनिज योजना', 'अन्य (Other)'],
        required: true,
        order_index: 0,
        section_en: 'Work Identification & Approval',
      },
      ...DEFAULT_FIELDS('SCH-06'),
    ],
  },
  {
    id: 'SCH-07',
    code: 'Scheme 07',
    name: 'बस्तर विकास प्राधिकरण',
    description: 'बस्तर विकास प्राधिकरण के अंतर्गत स्वीकृत एवं प्रगतिरत कार्यों की निगरानी।',
    color: '#15803d',
    is_active: true,
    fields: [
      {
        id: 'SCH-07-f1',
        field_key: 'agency',
        label_en: 'Agency',
        label_hi: 'एजेंसी',
        field_type: 'text',
        options: [],
        required: true,
        order_index: 0,
        section_en: 'Work Identification & Approval',
      },
      ...DEFAULT_FIELDS('SCH-07'),
    ],
  },
  {
    id: 'SCH-08',
    code: 'Scheme 08',
    name: 'नियद नेल्लानार योजना',
    description: 'नियद नेल्लानार योजना के अंतर्गत स्वीकृत एवं प्रगतिरत कार्यों की निगरानी।',
    color: '#c2410c',
    is_active: true,
    fields: DEFAULT_FIELDS('SCH-08'),
  },
];

export interface VillageEntry {
  name_hi: string;
  population: number;
  patwari_halka: string;
}

export interface ExtendedGramPanchayat extends GramPanchayat {
  patwari_halka?: string;
  villages?: VillageEntry[];
}

export const DANTEWADA_BLOCKS: Block[] = [
  { id: 'BLK-DTW', code: 'DTW', name_en: 'Dantewada', name_hi: 'दंतेवाड़ा', is_active: true },
  { id: 'BLK-GDM', code: 'GDM', name_en: 'Geedam', name_hi: 'गीदम', is_active: true },
  { id: 'BLK-KTK', code: 'KTK', name_en: 'Katekalyan', name_hi: 'कटेकल्याण', is_active: true },
  { id: 'BLK-KKD', code: 'KKD', name_en: 'Kuakonda', name_hi: 'कुआकोंडा', is_active: true },
];

export const DANTEWADA_GRAM_PANCHAYATS: ExtendedGramPanchayat[] = [
  {
    "id": "GP-DTW-01",
    "block_id": "BLK-DTW",
    "name_en": "केशापुर",
    "name_hi": "केशापुर",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "केशापुर",
        "population": 905,
        "patwari_halka": "1"
      },
      {
        "name_hi": "मिड़कुलनार",
        "population": 614,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-DTW-02",
    "block_id": "BLK-DTW",
    "name_en": "कंवलनार",
    "name_hi": "कंवलनार",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कंवलनार",
        "population": 1007,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-DTW-03",
    "block_id": "BLK-DTW",
    "name_en": "भोगाम",
    "name_hi": "भोगाम",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "भोगाम",
        "population": 841,
        "patwari_halka": "1"
      },
      {
        "name_hi": "पुरनतरई",
        "population": 449,
        "patwari_halka": "1"
      },
      {
        "name_hi": "रेवानार (वीरान)",
        "population": 0,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-DTW-04",
    "block_id": "BLK-DTW",
    "name_en": "टेकनार",
    "name_hi": "टेकनार",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "टेकनार",
        "population": 1797,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-DTW-05",
    "block_id": "BLK-DTW",
    "name_en": "चितालंका",
    "name_hi": "चितालंका",
    "patwari_halka": "15",
    "is_active": true,
    "villages": [
      {
        "name_hi": "चितालंका",
        "population": 2290,
        "patwari_halka": "15"
      }
    ]
  },
  {
    "id": "GP-DTW-06",
    "block_id": "BLK-DTW",
    "name_en": "बालपेट",
    "name_hi": "बालपेट",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बालपेट",
        "population": 1568,
        "patwari_halka": "4"
      },
      {
        "name_hi": "भैरमबंद",
        "population": 324,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-DTW-07",
    "block_id": "BLK-DTW",
    "name_en": "पोन्दूम 01",
    "name_hi": "पोन्दूम 01",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पोन्दूम 01",
        "population": 1636,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-DTW-08",
    "block_id": "BLK-DTW",
    "name_en": "पोन्दूम 02",
    "name_hi": "पोन्दूम 02",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पोन्दूम 02",
        "population": 1127,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-DTW-09",
    "block_id": "BLK-DTW",
    "name_en": "कावडगांव",
    "name_hi": "कावडगांव",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कावड़गांव",
        "population": 941,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-DTW-10",
    "block_id": "BLK-DTW",
    "name_en": "डूमाम",
    "name_hi": "डूमाम",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "डुमाम",
        "population": 523,
        "patwari_halka": "6"
      },
      {
        "name_hi": "दाबपाल",
        "population": 393,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-DTW-11",
    "block_id": "BLK-DTW",
    "name_en": "जारम",
    "name_hi": "जारम",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "जारम",
        "population": 716,
        "patwari_halka": "6"
      },
      {
        "name_hi": "मेण्डोली",
        "population": 731,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-DTW-12",
    "block_id": "BLK-DTW",
    "name_en": "बालूद",
    "name_hi": "बालूद",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बालूद",
        "population": 3352,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-DTW-13",
    "block_id": "BLK-DTW",
    "name_en": "चितालूर",
    "name_hi": "चितालूर",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "चितालूर",
        "population": 1020,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-DTW-14",
    "block_id": "BLK-DTW",
    "name_en": "तुड़पारास",
    "name_hi": "तुड़पारास",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "तुड़पारास",
        "population": 481,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-DTW-15",
    "block_id": "BLK-DTW",
    "name_en": "डेगलरास",
    "name_hi": "डेगलरास",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "डेगलरास",
        "population": 672,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-DTW-16",
    "block_id": "BLK-DTW",
    "name_en": "पण्डेवार",
    "name_hi": "पण्डेवार",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पण्डेवार",
        "population": 680,
        "patwari_halka": "12"
      },
      {
        "name_hi": "गोंदपाल",
        "population": 349,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-DTW-17",
    "block_id": "BLK-DTW",
    "name_en": "झिरका",
    "name_hi": "झिरका",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "झिरका",
        "population": 305,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-DTW-18",
    "block_id": "BLK-DTW",
    "name_en": "मंगनार",
    "name_hi": "मंगनार",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मंगनार",
        "population": 608,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-DTW-19",
    "block_id": "BLK-DTW",
    "name_en": "कुपेर",
    "name_hi": "कुपेर",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कुपेर",
        "population": 985,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-DTW-20",
    "block_id": "BLK-DTW",
    "name_en": "कामालूर",
    "name_hi": "कामालूर",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कामालूर",
        "population": 557,
        "patwari_halka": "12"
      },
      {
        "name_hi": "बासनपुर",
        "population": 226,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-DTW-21",
    "block_id": "BLK-DTW",
    "name_en": "कुन्देली",
    "name_hi": "कुन्देली",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कुन्देली",
        "population": 572,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-DTW-22",
    "block_id": "BLK-DTW",
    "name_en": "कुम्हाररास",
    "name_hi": "कुम्हाररास",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कुम्हाररास",
        "population": 1309,
        "patwari_halka": "11"
      },
      {
        "name_hi": "करंजेनार",
        "population": 139,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-DTW-23",
    "block_id": "BLK-DTW",
    "name_en": "मटेनार",
    "name_hi": "मटेनार",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मटेनार",
        "population": 1516,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-DTW-24",
    "block_id": "BLK-DTW",
    "name_en": "मुरकी",
    "name_hi": "मुरकी",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मुरकी",
        "population": 721,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-DTW-25",
    "block_id": "BLK-DTW",
    "name_en": "फ्ुलनार",
    "name_hi": "फ्ुलनार",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "फ्ुलनार",
        "population": 920,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-DTW-26",
    "block_id": "BLK-DTW",
    "name_en": "मुस्केल",
    "name_hi": "मुस्केल",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मुस्केल",
        "population": 640,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-DTW-27",
    "block_id": "BLK-DTW",
    "name_en": "मेटापाल 01",
    "name_hi": "मेटापाल 01",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मेटापाल 01",
        "population": 2760,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-DTW-28",
    "block_id": "BLK-DTW",
    "name_en": "मेटापाल 02",
    "name_hi": "मेटापाल 02",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मेटापाल 02",
        "population": 1675,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-DTW-29",
    "block_id": "BLK-DTW",
    "name_en": "तोयलंका",
    "name_hi": "तोयलंका",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "तोयलंका",
        "population": 1088,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-DTW-30",
    "block_id": "BLK-DTW",
    "name_en": "गदापाल",
    "name_hi": "गदापाल",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गदापाल",
        "population": 1671,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-DTW-31",
    "block_id": "BLK-DTW",
    "name_en": "चन्देनार",
    "name_hi": "चन्देनार",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "चन्देनार",
        "population": 1435,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-DTW-32",
    "block_id": "BLK-DTW",
    "name_en": "गामावाड़ा",
    "name_hi": "गामावाड़ा",
    "patwari_halka": "13",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गामावाड़ा",
        "population": 1574,
        "patwari_halka": "13"
      }
    ]
  },
  {
    "id": "GP-DTW-33",
    "block_id": "BLK-DTW",
    "name_en": "भांसी",
    "name_hi": "भांसी",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "भांसी",
        "population": 1365,
        "patwari_halka": "1"
      },
      {
        "name_hi": "पोरोकमेली",
        "population": 200,
        "patwari_halka": "1"
      },
      {
        "name_hi": "झारालावा(वीरान)",
        "population": 0,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-DTW-34",
    "block_id": "BLK-DTW",
    "name_en": "धुरली",
    "name_hi": "धुरली",
    "patwari_halka": "13",
    "is_active": true,
    "villages": [
      {
        "name_hi": "धुरली",
        "population": 2068,
        "patwari_halka": "13"
      }
    ]
  },
  {
    "id": "GP-DTW-35",
    "block_id": "BLK-DTW",
    "name_en": "मसेनार",
    "name_hi": "मसेनार",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मसेनार",
        "population": 2048,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-DTW-36",
    "block_id": "BLK-DTW",
    "name_en": "गंजेनार",
    "name_hi": "गंजेनार",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गंजेनार",
        "population": 2109,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-DTW-37",
    "block_id": "BLK-DTW",
    "name_en": "मोलसनार",
    "name_hi": "मोलसनार",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मोलसनार",
        "population": 1619,
        "patwari_halka": "4"
      },
      {
        "name_hi": "उदेला",
        "population": 212,
        "patwari_halka": "4"
      },
      {
        "name_hi": "कुहचेपाल",
        "population": 267,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-DTW-38",
    "block_id": "BLK-DTW",
    "name_en": "बडे कमेली",
    "name_hi": "बडे कमेली",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े कमेली",
        "population": 1741,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-DTW-39",
    "block_id": "BLK-DTW",
    "name_en": "पाढ़ापूर",
    "name_hi": "पाढ़ापूर",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पाढ़ापूर",
        "population": 406,
        "patwari_halka": "3"
      },
      {
        "name_hi": "पीना बचेली",
        "population": 321,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-DTW-40",
    "block_id": "BLK-DTW",
    "name_en": "बेनपाल",
    "name_hi": "बेनपाल",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बेनपाल",
        "population": 709,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-DTW-41",
    "block_id": "BLK-DTW",
    "name_en": "दुगेली",
    "name_hi": "दुगेली",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "दुगेली",
        "population": 2646,
        "patwari_halka": "6"
      },
      {
        "name_hi": "चोलनार (वीरान)",
        "population": 0,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-DTW-42",
    "block_id": "BLK-DTW",
    "name_en": "नेटापुर",
    "name_hi": "नेटापुर",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नेटापुर",
        "population": 728,
        "patwari_halka": "9"
      },
      {
        "name_hi": "बड़ेगोडरे",
        "population": 320,
        "patwari_halka": "9"
      },
      {
        "name_hi": "छोटेगोडरे",
        "population": 105,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-DTW-43",
    "block_id": "BLK-DTW",
    "name_en": "नेरली",
    "name_hi": "नेरली",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नेरली",
        "population": 871,
        "patwari_halka": "3"
      },
      {
        "name_hi": "बेहनार",
        "population": 430,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-DTW-44",
    "block_id": "BLK-DTW",
    "name_en": "बड़े बचेली",
    "name_hi": "बड़े बचेली",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े बचेली",
        "population": 2321,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-GDM-01",
    "block_id": "BLK-GDM",
    "name_en": "तुमरीगुण्डा",
    "name_hi": "तुमरीगुण्डा",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "तुमरीगुण्डा",
        "population": 1121,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-GDM-02",
    "block_id": "BLK-GDM",
    "name_en": "चेरपाल",
    "name_hi": "चेरपाल",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "चेरपाल",
        "population": 381,
        "patwari_halka": "1"
      },
      {
        "name_hi": "पदमेटा",
        "population": 321,
        "patwari_halka": "1"
      },
      {
        "name_hi": "छोटे करका",
        "population": 349,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-GDM-03",
    "block_id": "BLK-GDM",
    "name_en": "कौरगांव",
    "name_hi": "कौरगांव",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कौरगांव",
        "population": 1439,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-GDM-04",
    "block_id": "BLK-GDM",
    "name_en": "पाहूरनार",
    "name_hi": "पाहूरनार",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पाहूरनार",
        "population": 767,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-GDM-05",
    "block_id": "BLK-GDM",
    "name_en": "बड़े करका",
    "name_hi": "बड़े करका",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े करका",
        "population": 669,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-GDM-06",
    "block_id": "BLK-GDM",
    "name_en": "मूचनार",
    "name_hi": "मूचनार",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मूचनार",
        "population": 916,
        "patwari_halka": "2"
      },
      {
        "name_hi": "मलेमुण्डा",
        "population": 385,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-GDM-07",
    "block_id": "BLK-GDM",
    "name_en": "कोरलापाल",
    "name_hi": "कोरलापाल",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कोरलापाल",
        "population": 759,
        "patwari_halka": "2"
      },
      {
        "name_hi": "नागफ्नी",
        "population": 629,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-GDM-08",
    "block_id": "BLK-GDM",
    "name_en": "भटपाल",
    "name_hi": "भटपाल",
    "patwari_halka": "14",
    "is_active": true,
    "villages": [
      {
        "name_hi": "भटपाल",
        "population": 755,
        "patwari_halka": "14"
      },
      {
        "name_hi": "उदेनार",
        "population": 418,
        "patwari_halka": "14"
      },
      {
        "name_hi": "नेऊरनार",
        "population": 347,
        "patwari_halka": "14"
      }
    ]
  },
  {
    "id": "GP-GDM-09",
    "block_id": "BLK-GDM",
    "name_en": "हितामेटा",
    "name_hi": "हितामेटा",
    "patwari_halka": "14",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हितामेटा",
        "population": 1251,
        "patwari_halka": "14"
      }
    ]
  },
  {
    "id": "GP-GDM-10",
    "block_id": "BLK-GDM",
    "name_en": "हिड़पाल",
    "name_hi": "हिड़पाल",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हिड़पाल",
        "population": 428,
        "patwari_halka": "12"
      },
      {
        "name_hi": "बालेंगपाल",
        "population": 333,
        "patwari_halka": "12"
      },
      {
        "name_hi": "भालूनाला",
        "population": 280,
        "patwari_halka": "12"
      },
      {
        "name_hi": "नोरली",
        "population": 60,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-GDM-11",
    "block_id": "BLK-GDM",
    "name_en": "कोरकोटी",
    "name_hi": "कोरकोटी",
    "patwari_halka": "14",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कोरकोटी",
        "population": 821,
        "patwari_halka": "14"
      },
      {
        "name_hi": "रेका",
        "population": 277,
        "patwari_halka": "14"
      }
    ]
  },
  {
    "id": "GP-GDM-12",
    "block_id": "BLK-GDM",
    "name_en": "उपेट",
    "name_hi": "उपेट",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "उपेट",
        "population": 513,
        "patwari_halka": "12"
      },
      {
        "name_hi": "पुरनतराई",
        "population": 609,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-GDM-13",
    "block_id": "BLK-GDM",
    "name_en": "रोंजे",
    "name_hi": "रोंजे",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "रोंजे",
        "population": 1245,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-GDM-14",
    "block_id": "BLK-GDM",
    "name_en": "जोड़ातराई",
    "name_hi": "जोड़ातराई",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "जोड़ातराई",
        "population": 808,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-GDM-15",
    "block_id": "BLK-GDM",
    "name_en": "हारला",
    "name_hi": "हारला",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हारला",
        "population": 346,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-GDM-16",
    "block_id": "BLK-GDM",
    "name_en": "छिन्दनार",
    "name_hi": "छिन्दनार",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "छिन्दनार",
        "population": 1390,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-GDM-17",
    "block_id": "BLK-GDM",
    "name_en": "गुमलनार",
    "name_hi": "गुमलनार",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गुमलनार",
        "population": 897,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-GDM-18",
    "block_id": "BLK-GDM",
    "name_en": "नेलगोड़ा",
    "name_hi": "नेलगोड़ा",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नेलगोड़ा",
        "population": 244,
        "patwari_halka": "5"
      },
      {
        "name_hi": "कांदाकरका",
        "population": 60,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-GDM-19",
    "block_id": "BLK-GDM",
    "name_en": "मुस्तलनार",
    "name_hi": "मुस्तलनार",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मुस्तलनार",
        "population": 737,
        "patwari_halka": "3"
      },
      {
        "name_hi": "सालनार",
        "population": 330,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-GDM-20",
    "block_id": "BLK-GDM",
    "name_en": "छोटे तुमनार",
    "name_hi": "छोटे तुमनार",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "छोटे तुमनार",
        "population": 1535,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-GDM-21",
    "block_id": "BLK-GDM",
    "name_en": "मोफ्लनार",
    "name_hi": "मोफ्लनार",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मोफ्लनार",
        "population": 898,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-GDM-22",
    "block_id": "BLK-GDM",
    "name_en": "गुटोली",
    "name_hi": "गुटोली",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गुटोली",
        "population": 608,
        "patwari_halka": "4"
      },
      {
        "name_hi": "तारलापाल",
        "population": 549,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-GDM-23",
    "block_id": "BLK-GDM",
    "name_en": "कासोली 01",
    "name_hi": "कासोली 01",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कासोली 01",
        "population": 2303,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-GDM-24",
    "block_id": "BLK-GDM",
    "name_en": "कासोली 02",
    "name_hi": "कासोली 02",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कासोली 02",
        "population": 715,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-GDM-25",
    "block_id": "BLK-GDM",
    "name_en": "बुदपदर",
    "name_hi": "बुदपदर",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बुदपदर",
        "population": 468,
        "patwari_halka": "10"
      },
      {
        "name_hi": "जपोड़ी",
        "population": 85,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-GDM-26",
    "block_id": "BLK-GDM",
    "name_en": "हीरानार 01",
    "name_hi": "हीरानार 01",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हीरानार 01",
        "population": 803,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-GDM-27",
    "block_id": "BLK-GDM",
    "name_en": "हीरानार 02",
    "name_hi": "हीरानार 02",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हीरानार 02",
        "population": 723,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-GDM-28",
    "block_id": "BLK-GDM",
    "name_en": "घोटपाल 01",
    "name_hi": "घोटपाल 01",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "घोटपाल 01",
        "population": 1606,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-GDM-29",
    "block_id": "BLK-GDM",
    "name_en": "घोटपाल 02",
    "name_hi": "घोटपाल 02",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "घोटपाल 02",
        "population": 731,
        "patwari_halka": "11"
      },
      {
        "name_hi": "बट्टीनामा",
        "population": 280,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-GDM-30",
    "block_id": "BLK-GDM",
    "name_en": "नागूल",
    "name_hi": "नागूल",
    "patwari_halka": "15",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नागूल",
        "population": 957,
        "patwari_halka": "15"
      },
      {
        "name_hi": "हिरोली",
        "population": 115,
        "patwari_halka": "15"
      }
    ]
  },
  {
    "id": "GP-GDM-31",
    "block_id": "BLK-GDM",
    "name_en": "कटुलनार",
    "name_hi": "कटुलनार",
    "patwari_halka": "15",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कटुलनार",
        "population": 1081,
        "patwari_halka": "15"
      }
    ]
  },
  {
    "id": "GP-GDM-32",
    "block_id": "BLK-GDM",
    "name_en": "माड़पाल",
    "name_hi": "माड़पाल",
    "patwari_halka": "15",
    "is_active": true,
    "villages": [
      {
        "name_hi": "माड़पाल",
        "population": 434,
        "patwari_halka": "15"
      }
    ]
  },
  {
    "id": "GP-GDM-33",
    "block_id": "BLK-GDM",
    "name_en": "मड़से",
    "name_hi": "मड़से",
    "patwari_halka": "15",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मड़से",
        "population": 1098,
        "patwari_halka": "15"
      }
    ]
  },
  {
    "id": "GP-GDM-34",
    "block_id": "BLK-GDM",
    "name_en": "कारली 01",
    "name_hi": "कारली 01",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कारली 01",
        "population": 4207,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-GDM-35",
    "block_id": "BLK-GDM",
    "name_en": "कारली 02",
    "name_hi": "कारली 02",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कारली 02",
        "population": 874,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-GDM-36",
    "block_id": "BLK-GDM",
    "name_en": "बड़े कारली",
    "name_hi": "बड़े कारली",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े कारली",
        "population": 1811,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-GDM-37",
    "block_id": "BLK-GDM",
    "name_en": "बड़े सुरोखी",
    "name_hi": "बड़े सुरोखी",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े सुरोखी",
        "population": 689,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-GDM-38",
    "block_id": "BLK-GDM",
    "name_en": "सियानार",
    "name_hi": "सियानार",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "सियानार",
        "population": 743,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-GDM-39",
    "block_id": "BLK-GDM",
    "name_en": "समलूर",
    "name_hi": "समलूर",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "समलूर",
        "population": 1600,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-GDM-40",
    "block_id": "BLK-GDM",
    "name_en": "बड़े तुमनार",
    "name_hi": "बड़े तुमनार",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े तुमनार",
        "population": 1795,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-GDM-41",
    "block_id": "BLK-GDM",
    "name_en": "बोदली",
    "name_hi": "बोदली",
    "patwari_halka": "19",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बोदली",
        "population": 1366,
        "patwari_halka": "19"
      }
    ]
  },
  {
    "id": "GP-GDM-42",
    "block_id": "BLK-GDM",
    "name_en": "फ्ुंडरी",
    "name_hi": "फ्ुंडरी",
    "patwari_halka": "19",
    "is_active": true,
    "villages": [
      {
        "name_hi": "फ्ुंडरी",
        "population": 512,
        "patwari_halka": "19"
      },
      {
        "name_hi": "फ्रसमदुर",
        "population": 243,
        "patwari_halka": "19"
      }
    ]
  },
  {
    "id": "GP-GDM-43",
    "block_id": "BLK-GDM",
    "name_en": "बंागापाल",
    "name_hi": "बंागापाल",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बंागापाल",
        "population": 1154,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-GDM-44",
    "block_id": "BLK-GDM",
    "name_en": "मुंडेर",
    "name_hi": "मुंडेर",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मुंडेर",
        "population": 635,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-GDM-45",
    "block_id": "BLK-GDM",
    "name_en": "आलनार",
    "name_hi": "आलनार",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "आलनार",
        "population": 900,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-GDM-46",
    "block_id": "BLK-GDM",
    "name_en": "कुंडेनार",
    "name_hi": "कुंडेनार",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कुंडेनार",
        "population": 445,
        "patwari_halka": "7"
      },
      {
        "name_hi": "मासोड़ी",
        "population": 345,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-GDM-47",
    "block_id": "BLK-GDM",
    "name_en": "फ्रसपाल",
    "name_hi": "फ्रसपाल",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "फ्रसपाल",
        "population": 1838,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-GDM-48",
    "block_id": "BLK-GDM",
    "name_en": "बिंजाम",
    "name_hi": "बिंजाम",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बिंजाम",
        "population": 1164,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-GDM-49",
    "block_id": "BLK-GDM",
    "name_en": "झोडि़याबाड़म",
    "name_hi": "झोडि़याबाड़म",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "झोडि़याबाड़म",
        "population": 686,
        "patwari_halka": "8"
      },
      {
        "name_hi": "कुतुलनार",
        "population": 311,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-GDM-50",
    "block_id": "BLK-GDM",
    "name_en": "हारम 01",
    "name_hi": "हारम 01",
    "patwari_halka": "20",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हारम 01",
        "population": 1891,
        "patwari_halka": "20"
      }
    ]
  },
  {
    "id": "GP-GDM-51",
    "block_id": "BLK-GDM",
    "name_en": "हारम 02",
    "name_hi": "हारम 02",
    "patwari_halka": "20",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हारम 02",
        "population": 1101,
        "patwari_halka": "20"
      }
    ]
  },
  {
    "id": "GP-GDM-52",
    "block_id": "BLK-GDM",
    "name_en": "हाउरनार",
    "name_hi": "हाउरनार",
    "patwari_halka": "20",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हाउरनार",
        "population": 1804,
        "patwari_halka": "20"
      }
    ]
  },
  {
    "id": "GP-GDM-53",
    "block_id": "BLK-GDM",
    "name_en": "बड़े पनेड़ा 01",
    "name_hi": "बड़े पनेड़ा 01",
    "patwari_halka": "16",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े पनेड़ा 01",
        "population": 1079,
        "patwari_halka": "16"
      }
    ]
  },
  {
    "id": "GP-GDM-54",
    "block_id": "BLK-GDM",
    "name_en": "बड़े पनेड़ा 02",
    "name_hi": "बड़े पनेड़ा 02",
    "patwari_halka": "16",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े पनेड़ा 02",
        "population": 757,
        "patwari_halka": "16"
      }
    ]
  },
  {
    "id": "GP-GDM-55",
    "block_id": "BLK-GDM",
    "name_en": "जावंगा",
    "name_hi": "जावंगा",
    "patwari_halka": "18",
    "is_active": true,
    "villages": [
      {
        "name_hi": "जावंगा",
        "population": 1489,
        "patwari_halka": "18"
      }
    ]
  },
  {
    "id": "GP-GDM-56",
    "block_id": "BLK-GDM",
    "name_en": "गुमड़ा",
    "name_hi": "गुमड़ा",
    "patwari_halka": "18",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गुमड़ा",
        "population": 2163,
        "patwari_halka": "18"
      }
    ]
  },
  {
    "id": "GP-GDM-57",
    "block_id": "BLK-GDM",
    "name_en": "फुंडरी",
    "name_hi": "फुंडरी",
    "patwari_halka": "42",
    "is_active": true,
    "villages": [
      {
        "name_hi": "फुंडरी",
        "population": 0,
        "patwari_halka": "42"
      }
    ]
  },
  {
    "id": "GP-KKD-01",
    "block_id": "BLK-KKD",
    "name_en": "गढ़मिरी",
    "name_hi": "गढ़मिरी",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गढ़मिरी",
        "population": 2743,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-KKD-02",
    "block_id": "BLK-KKD",
    "name_en": "रेंगानार",
    "name_hi": "रेंगानार",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "रेंगानार",
        "population": 480,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-KKD-03",
    "block_id": "BLK-KKD",
    "name_en": "नकुलनार",
    "name_hi": "नकुलनार",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नकुलनार",
        "population": 2050,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-KKD-04",
    "block_id": "BLK-KKD",
    "name_en": "कुआकोण्डा",
    "name_hi": "कुआकोण्डा",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कुआकोण्डा",
        "population": 2864,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-KKD-05",
    "block_id": "BLK-KKD",
    "name_en": "हल्बारास",
    "name_hi": "हल्बारास",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हल्बारास",
        "population": 762,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-KKD-06",
    "block_id": "BLK-KKD",
    "name_en": "हितावर",
    "name_hi": "हितावर",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हितावर",
        "population": 1253,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KKD-07",
    "block_id": "BLK-KKD",
    "name_en": "मैलावाड़ा",
    "name_hi": "मैलावाड़ा",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मैलावाड़ा",
        "population": 2010,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KKD-08",
    "block_id": "BLK-KKD",
    "name_en": "गोंगपाल",
    "name_hi": "गोंगपाल",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गोंगपाल",
        "population": 1076,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KKD-09",
    "block_id": "BLK-KKD",
    "name_en": "बड़े हड़मा मुण्डा",
    "name_hi": "बड़े हड़मा मुण्डा",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े हड़मा मुण्डा",
        "population": 467,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KKD-10",
    "block_id": "BLK-KKD",
    "name_en": "शयामगिरी",
    "name_hi": "शयामगिरी",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "शयामगिरी",
        "population": 879,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-KKD-11",
    "block_id": "BLK-KKD",
    "name_en": "खूंटेपाल",
    "name_hi": "खूंटेपाल",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "खुटेपाल",
        "population": 501,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-KKD-12",
    "block_id": "BLK-KKD",
    "name_en": "माहराहाऊरनार",
    "name_hi": "माहराहाऊरनार",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "माहराहाऊरनार",
        "population": 385,
        "patwari_halka": "5"
      },
      {
        "name_hi": "दोरीरास",
        "population": 250,
        "patwari_halka": "5"
      },
      {
        "name_hi": "पेंटा",
        "population": 394,
        "patwari_halka": "5"
      },
      {
        "name_hi": "लेण्ड्रा",
        "population": 307,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-KKD-13",
    "block_id": "BLK-KKD",
    "name_en": "टिकनपाल",
    "name_hi": "टिकनपाल",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "टिकनपाल",
        "population": 3221,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-KKD-14",
    "block_id": "BLK-KKD",
    "name_en": "कड़मपाल",
    "name_hi": "कड़मपाल",
    "patwari_halka": "15",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कड़मपाल",
        "population": 969,
        "patwari_halka": "15"
      }
    ]
  },
  {
    "id": "GP-KKD-15",
    "block_id": "BLK-KKD",
    "name_en": "कोड़ेनार",
    "name_hi": "कोड़ेनार",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कोड़ेनार",
        "population": 1843,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-KKD-16",
    "block_id": "BLK-KKD",
    "name_en": "मदाड़ी",
    "name_hi": "मदाड़ी",
    "patwari_halka": "15",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मदाड़ी",
        "population": 1034,
        "patwari_halka": "15"
      },
      {
        "name_hi": "पेरपा",
        "population": 410,
        "patwari_halka": "15"
      }
    ]
  },
  {
    "id": "GP-KKD-17",
    "block_id": "BLK-KKD",
    "name_en": "हिरोली",
    "name_hi": "हिरोली",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "हिरोली",
        "population": 802,
        "patwari_halka": "9"
      },
      {
        "name_hi": "पूरंगेल",
        "population": 253,
        "patwari_halka": "9"
      },
      {
        "name_hi": "पीरनार",
        "population": 336,
        "patwari_halka": "9"
      },
      {
        "name_hi": "लावा",
        "population": 88,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-KKD-18",
    "block_id": "BLK-KKD",
    "name_en": "समलवार",
    "name_hi": "समलवार",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "समलवार",
        "population": 1024,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KKD-19",
    "block_id": "BLK-KKD",
    "name_en": "मड़कामीरास",
    "name_hi": "मड़कामीरास",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मड़कामीरास",
        "population": 400,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KKD-20",
    "block_id": "BLK-KKD",
    "name_en": "कलेपाल",
    "name_hi": "कलेपाल",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कलेपाल",
        "population": 509,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KKD-21",
    "block_id": "BLK-KKD",
    "name_en": "चोलनार",
    "name_hi": "चोलनार",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "चोलनार",
        "population": 919,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KKD-22",
    "block_id": "BLK-KKD",
    "name_en": "पालनार",
    "name_hi": "पालनार",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पालनार",
        "population": 1961,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-KKD-23",
    "block_id": "BLK-KKD",
    "name_en": "फुलपाड़",
    "name_hi": "फुलपाड़",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "फुलपाड़",
        "population": 1953,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-KKD-24",
    "block_id": "BLK-KKD",
    "name_en": "जबेली",
    "name_hi": "जबेली",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "जबेली",
        "population": 1084,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-KKD-25",
    "block_id": "BLK-KKD",
    "name_en": "समेली",
    "name_hi": "समेली",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "समेली",
        "population": 1768,
        "patwari_halka": "11"
      },
      {
        "name_hi": "माडेंदा",
        "population": 316,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-KKD-26",
    "block_id": "BLK-KKD",
    "name_en": "कुटरेम",
    "name_hi": "कुटरेम",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कुटरेम",
        "population": 579,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-KKD-27",
    "block_id": "BLK-KKD",
    "name_en": "तनेली",
    "name_hi": "तनेली",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "तनेली",
        "population": 372,
        "patwari_halka": "10"
      },
      {
        "name_hi": "पेंडका",
        "population": 208,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-KKD-28",
    "block_id": "BLK-KKD",
    "name_en": "गुमियापाल",
    "name_hi": "गुमियापाल",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गुमियापाल",
        "population": 1134,
        "patwari_halka": "10"
      },
      {
        "name_hi": "आलनार",
        "population": 270,
        "patwari_halka": "10"
      },
      {
        "name_hi": "बेनपाल",
        "population": 278,
        "patwari_halka": "10"
      },
      {
        "name_hi": "बड़े पल्ली",
        "population": 223,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-KKD-29",
    "block_id": "BLK-KKD",
    "name_en": "अरनपुर",
    "name_hi": "अरनपुर",
    "patwari_halka": "13",
    "is_active": true,
    "villages": [
      {
        "name_hi": "अरनपुर",
        "population": 748,
        "patwari_halka": "13"
      },
      {
        "name_hi": "अचेली",
        "population": 267,
        "patwari_halka": "13"
      },
      {
        "name_hi": "मेडपाल",
        "population": 187,
        "patwari_halka": "13"
      }
    ]
  },
  {
    "id": "GP-KKD-30",
    "block_id": "BLK-KKD",
    "name_en": "नीलावाया",
    "name_hi": "नीलावाया",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नीलावाया",
        "population": 701,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-KKD-31",
    "block_id": "BLK-KKD",
    "name_en": "अरबे",
    "name_hi": "अरबे",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "अरबे",
        "population": 516,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-KKD-32",
    "block_id": "BLK-KKD",
    "name_en": "रेवाली",
    "name_hi": "रेवाली",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "रेवाली",
        "population": 870,
        "patwari_halka": "8"
      },
      {
        "name_hi": "बर्रेम",
        "population": 131,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KKD-33",
    "block_id": "BLK-KKD",
    "name_en": "बुरगूम",
    "name_hi": "बुरगूम",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बुरगूम",
        "population": 1008,
        "patwari_halka": "8"
      },
      {
        "name_hi": "पुजारीपाल",
        "population": 173,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KKD-34",
    "block_id": "BLK-KKD",
    "name_en": "पोटाली",
    "name_hi": "पोटाली",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पोटाली",
        "population": 1335,
        "patwari_halka": "12"
      },
      {
        "name_hi": "मेटादरभा",
        "population": 398,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-KKD-35",
    "block_id": "BLK-KKD",
    "name_en": "नहाड़ी",
    "name_hi": "नहाड़ी",
    "patwari_halka": "14",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नहाड़ी",
        "population": 358,
        "patwari_halka": "14"
      },
      {
        "name_hi": "कोकाड़ी",
        "population": 813,
        "patwari_halka": "14"
      }
    ]
  },
  {
    "id": "GP-KKD-36",
    "block_id": "BLK-KKD",
    "name_en": "मुलेर",
    "name_hi": "मुलेर",
    "patwari_halka": "14",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मुलेर",
        "population": 474,
        "patwari_halka": "14"
      }
    ]
  },
  {
    "id": "GP-KTK-01",
    "block_id": "BLK-KTK",
    "name_en": "गाटम",
    "name_hi": "गाटम",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गाटम",
        "population": 1204,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KTK-02",
    "block_id": "BLK-KTK",
    "name_en": "मथाड़ी",
    "name_hi": "मथाड़ी",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मथाड़ी",
        "population": 841,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KTK-03",
    "block_id": "BLK-KTK",
    "name_en": "बेंगलूर",
    "name_hi": "बेंगलूर",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बंेगलूर",
        "population": 1088,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KTK-04",
    "block_id": "BLK-KTK",
    "name_en": "कटेकल्याण",
    "name_hi": "कटेकल्याण",
    "patwari_halka": "3",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कटेकल्याण",
        "population": 2278,
        "patwari_halka": "3"
      },
      {
        "name_hi": "लखारास",
        "population": 576,
        "patwari_halka": "3"
      }
    ]
  },
  {
    "id": "GP-KTK-05",
    "block_id": "BLK-KTK",
    "name_en": "बडेलखापाल",
    "name_hi": "बडेलखापाल",
    "patwari_halka": "2",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़ंेलखापाल",
        "population": 2040,
        "patwari_halka": "2"
      }
    ]
  },
  {
    "id": "GP-KTK-06",
    "block_id": "BLK-KTK",
    "name_en": "टेटम",
    "name_hi": "टेटम",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "टेटम",
        "population": 864,
        "patwari_halka": "12"
      },
      {
        "name_hi": "कोडरीपाल",
        "population": 269,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-KTK-07",
    "block_id": "BLK-KTK",
    "name_en": "नयानार",
    "name_hi": "नयानार",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नयानार",
        "population": 465,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-KTK-08",
    "block_id": "BLK-KTK",
    "name_en": "धनीकरका",
    "name_hi": "धनीकरका",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "धनीकरका",
        "population": 690,
        "patwari_halka": "1"
      },
      {
        "name_hi": "बुरदीकरका",
        "population": 273,
        "patwari_halka": "1"
      },
      {
        "name_hi": "नड़ीयापदर",
        "population": 20,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-KTK-09",
    "block_id": "BLK-KTK",
    "name_en": "दुवालीकरका",
    "name_hi": "दुवालीकरका",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "दुवालीकरका",
        "population": 539,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-KTK-10",
    "block_id": "BLK-KTK",
    "name_en": "सूरनार",
    "name_hi": "सूरनार",
    "patwari_halka": "1",
    "is_active": true,
    "villages": [
      {
        "name_hi": "सूरनार",
        "population": 2094,
        "patwari_halka": "1"
      }
    ]
  },
  {
    "id": "GP-KTK-11",
    "block_id": "BLK-KTK",
    "name_en": "तेलम",
    "name_hi": "तेलम",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "तेलम",
        "population": 1355,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-KTK-12",
    "block_id": "BLK-KTK",
    "name_en": "कोरीरास",
    "name_hi": "कोरीरास",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "कोरीरास",
        "population": 725,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-KTK-13",
    "block_id": "BLK-KTK",
    "name_en": "छोटे बेड़मा",
    "name_hi": "छोटे बेड़मा",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "छोटे बेड़मा",
        "population": 419,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-KTK-14",
    "block_id": "BLK-KTK",
    "name_en": "बडे बेड़मा",
    "name_hi": "बडे बेड़मा",
    "patwari_halka": "10",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े बेड़मा",
        "population": 1755,
        "patwari_halka": "10"
      },
      {
        "name_hi": "किडरीरास",
        "population": 121,
        "patwari_halka": "10"
      }
    ]
  },
  {
    "id": "GP-KTK-15",
    "block_id": "BLK-KTK",
    "name_en": "मोखपाल",
    "name_hi": "मोखपाल",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मोखपाल",
        "population": 1917,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-KTK-16",
    "block_id": "BLK-KTK",
    "name_en": "छोटे गुडरा",
    "name_hi": "छोटे गुडरा",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "छोटे गुडरा",
        "population": 773,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-KTK-17",
    "block_id": "BLK-KTK",
    "name_en": "एटेपाल",
    "name_hi": "एटेपाल",
    "patwari_halka": "7",
    "is_active": true,
    "villages": [
      {
        "name_hi": "एटेपाल",
        "population": 704,
        "patwari_halka": "7"
      },
      {
        "name_hi": "जिहाकोड़ता",
        "population": 414,
        "patwari_halka": "7"
      }
    ]
  },
  {
    "id": "GP-KTK-18",
    "block_id": "BLK-KTK",
    "name_en": "तुमकपाल",
    "name_hi": "तुमकपाल",
    "patwari_halka": "12",
    "is_active": true,
    "villages": [
      {
        "name_hi": "तुमकपाल",
        "population": 1619,
        "patwari_halka": "12"
      }
    ]
  },
  {
    "id": "GP-KTK-19",
    "block_id": "BLK-KTK",
    "name_en": "गुडसे",
    "name_hi": "गुडसे",
    "patwari_halka": "6",
    "is_active": true,
    "villages": [
      {
        "name_hi": "गुड़से",
        "population": 2708,
        "patwari_halka": "6"
      }
    ]
  },
  {
    "id": "GP-KTK-20",
    "block_id": "BLK-KTK",
    "name_en": "महाराकरका",
    "name_hi": "महाराकरका",
    "patwari_halka": "9",
    "is_active": true,
    "villages": [
      {
        "name_hi": "माहराकरका",
        "population": 751,
        "patwari_halka": "9"
      },
      {
        "name_hi": "छोटे हड़मामुण्डा",
        "population": 165,
        "patwari_halka": "9"
      }
    ]
  },
  {
    "id": "GP-KTK-21",
    "block_id": "BLK-KTK",
    "name_en": "भूसारास",
    "name_hi": "भूसारास",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "भूसारास",
        "population": 1863,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-KTK-22",
    "block_id": "BLK-KTK",
    "name_en": "एड़पाल",
    "name_hi": "एड़पाल",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "एड़पाल",
        "population": 555,
        "patwari_halka": "11"
      },
      {
        "name_hi": "डोंड़पाल",
        "population": 287,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-KTK-23",
    "block_id": "BLK-KTK",
    "name_en": "दुधिरास",
    "name_hi": "दुधिरास",
    "patwari_halka": "11",
    "is_active": true,
    "villages": [
      {
        "name_hi": "दुधिरास",
        "population": 569,
        "patwari_halka": "11"
      }
    ]
  },
  {
    "id": "GP-KTK-24",
    "block_id": "BLK-KTK",
    "name_en": "बडे गुड़रा",
    "name_hi": "बडे गुड़रा",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े गुड़रा",
        "population": 1855,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KTK-25",
    "block_id": "BLK-KTK",
    "name_en": "पकनाचुंआ",
    "name_hi": "पकनाचुंआ",
    "patwari_halka": "8",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पकनाचुंआ",
        "population": 1760,
        "patwari_halka": "8"
      }
    ]
  },
  {
    "id": "GP-KTK-26",
    "block_id": "BLK-KTK",
    "name_en": "परचेली",
    "name_hi": "परचेली",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "परचेली",
        "population": 3012,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-KTK-27",
    "block_id": "BLK-KTK",
    "name_en": "नड़ेनार",
    "name_hi": "नड़ेनार",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "नड़ेनार",
        "population": 654,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-KTK-28",
    "block_id": "BLK-KTK",
    "name_en": "चिकपाल",
    "name_hi": "चिकपाल",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "चिकपाल",
        "population": 1047,
        "patwari_halka": "4"
      },
      {
        "name_hi": "मुनगा",
        "population": 236,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-KTK-29",
    "block_id": "BLK-KTK",
    "name_en": "मारजूम",
    "name_hi": "मारजूम",
    "patwari_halka": "4",
    "is_active": true,
    "villages": [
      {
        "name_hi": "मारजूम",
        "population": 1682,
        "patwari_halka": "4"
      }
    ]
  },
  {
    "id": "GP-KTK-30",
    "block_id": "BLK-KTK",
    "name_en": "बड़े गादम",
    "name_hi": "बड़े गादम",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "बड़े गादम",
        "population": 691,
        "patwari_halka": "5"
      },
      {
        "name_hi": "छोटे गादम",
        "population": 118,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-KTK-31",
    "block_id": "BLK-KTK",
    "name_en": "पर्तापगिरी",
    "name_hi": "पर्तापगिरी",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "पर्तापगिरी",
        "population": 553,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-KTK-32",
    "block_id": "BLK-KTK",
    "name_en": "जंगमपाल",
    "name_hi": "जंगमपाल",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "जंगमपाल",
        "population": 710,
        "patwari_halka": "5"
      },
      {
        "name_hi": "छोटे तोंगपाल",
        "population": 455,
        "patwari_halka": "5"
      }
    ]
  },
  {
    "id": "GP-KTK-33",
    "block_id": "BLK-KTK",
    "name_en": "छोटेलखापाल",
    "name_hi": "छोटेलखापाल",
    "patwari_halka": "5",
    "is_active": true,
    "villages": [
      {
        "name_hi": "छोटेलखापाल",
        "population": 621,
        "patwari_halka": "5"
      }
    ]
  }
];
