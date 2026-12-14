import type { MarketingEducationLevel } from '../services/adminMarketingService';

export type SeaPeHashtagGroupId = 'primary' | 'thcs' | 'thpt' | 'asean';

export interface SeaPeHashtagGroup {
  id: SeaPeHashtagGroupId;
  label: string;
  shortLabel: string;
  description: string;
  hashtags: string[];
}

export const SEA_PE_HASHTAG_GROUPS: SeaPeHashtagGroup[] = [
  {
    id: 'primary',
    label: 'Tiểu học Đông Nam Á (Primary / Elementary PE)',
    shortLabel: 'Tiểu học ĐNÁ',
    description: 'Tìm & tiếp cận GV Thể dục Tiểu học tại VN, Singapore, Philippines, Malaysia, Indonesia, Thái Lan',
    hashtags: [
      '#PrimaryPE',
      '#ElementaryPE',
      '#PhysEdPrimary',
      '#GDTCTieuHoc',
      '#GiaoVienTheDucTieuHoc',
      '#PJOKSD',
      '#MAPEHPrimary',
      '#CikguPJ',
      '#KidsPhysicalEducation',
    ],
  },
  {
    id: 'thcs',
    label: 'THCS Đông Nam Á (Middle / Lower Secondary PE)',
    shortLabel: 'THCS ĐNÁ',
    description: 'Tìm & tiếp cận GV Thể dục THCS / Trung học cơ sở khắp Đông Nam Á',
    hashtags: [
      '#MiddleSchoolPE',
      '#SecondaryPE',
      '#PhysEdSecondary',
      '#GDTCTHCS',
      '#GiaoVienTheDucTHCS',
      '#PJOKSMP',
      '#MAPEHTeacher',
      '#CikguPJK',
      '#SchoolSportsSEA',
    ],
  },
  {
    id: 'thpt',
    label: 'THPT Đông Nam Á (High School / Upper Secondary PE)',
    shortLabel: 'THPT ĐNÁ',
    description: 'Tìm & tiếp cận GV Thể dục THPT / Senior High School & HLV thể thao học đường ĐNÁ',
    hashtags: [
      '#HighSchoolPE',
      '#SeniorHighPE',
      '#PhysicalEducationHS',
      '#GDTCTHPT',
      '#GiaoVienTheDucTHPT',
      '#PJOKSMA',
      '#MAPEHHighSchool',
      '#YouthSportsSEA',
      '#SportsSciencePE',
    ],
  },
  {
    id: 'asean',
    label: 'Cộng đồng GV Thể dục Đông Nam Á (ASEAN · 6 nước)',
    shortLabel: 'ASEAN chung',
    description: 'Hashtag tổng hợp kết nối cộng đồng GV Thể dục khu vực Đông Nam Á (VN · SG · PH · MY · ID · TH)',
    hashtags: [
      '#PETeacher',
      '#PhysicalEducation',
      '#PhysEd',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#GDTC',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#PendidikanJasmani',
      '#ThaiPETeacher',
      '#PESmartPlan',
    ],
  },
];

export const QUICK_ALL_SEA_COMBO_HASHTAGS: string[] = [
  '#PETeacher',
  '#PhysicalEducation',
  '#PrimaryPE',
  '#MiddleSchoolPE',
  '#HighSchoolPE',
  '#SEAPETeachers',
  '#ASEANTeachers',
  '#GDTC',
  '#MAPEHTeacher',
  '#GuruPJOK',
  '#CikguPJK',
  '#SingaporePE',
];

export function mergeHashtagList(existing: string[], additions: string[], maxCount = 15): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of [...existing, ...additions]) {
    const cleaned = String(raw || '').trim().replace(/\s+/g, '');
    if (!cleaned) continue;
    const tag = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
    if (result.length >= maxCount) break;
  }
  return result;
}

export function getSeaGroupIdForLevel(level: MarketingEducationLevel): SeaPeHashtagGroupId {
  if (level === 'primary') return 'primary';
  if (level === 'thcs') return 'thcs';
  if (level === 'thpt') return 'thpt';
  return 'asean';
}

export function getAutoSeaSchoolHashtags(level?: MarketingEducationLevel): string[] {
  const aseanSchools = [
    '#SEAPETeachers',
    '#ASEANTeachers',
    '#PETeacher',
    '#PhysicalEducation',
    '#SingaporePE',
    '#DepEdMAPEH',
    '#GuruPJOK',
    '#CikguPJK',
    '#ThaiPETeacher',
    '#GDTC',
  ];
  if (level === 'primary') {
    return mergeHashtagList(
      ['#PrimaryPE', '#ElementaryPE', '#PJOKSD', '#MAPEHPrimary', '#GDTCTieuHoc'],
      aseanSchools,
      12
    );
  }
  if (level === 'thcs') {
    return mergeHashtagList(
      ['#MiddleSchoolPE', '#SecondaryPE', '#PJOKSMP', '#MAPEHTeacher', '#GDTCTHCS'],
      aseanSchools,
      12
    );
  }
  if (level === 'thpt') {
    return mergeHashtagList(
      ['#HighSchoolPE', '#SeniorHighPE', '#PJOKSMA', '#MAPEHHighSchool', '#GDTCTHPT'],
      aseanSchools,
      12
    );
  }
  return mergeHashtagList(
    ['#PrimaryPE', '#MiddleSchoolPE', '#HighSchoolPE', '#SchoolSportsSEA'],
    aseanSchools,
    12
  );
}
