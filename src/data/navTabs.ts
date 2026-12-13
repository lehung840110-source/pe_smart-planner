import React from 'react';
import {
  ScanLine,
  Images,
  FileSpreadsheet,
  BookOpen,
  Wand2,
  Printer,
  FlaskConical,
  Info,
  MessageSquareHeart
} from 'lucide-react';
import type { AppLanguage } from '../contexts/LanguageContext';

export interface WorkspaceNavTab {
  id: string;
  step: string;
  label: string;
  fullTitle: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  memberOnly: boolean;
}

export function getWorkspaceNavTabs(imageCount: number, lang: AppLanguage = 'vi'): WorkspaceNavTab[] {
  const isEn = lang === 'en';
  return [
    {
      id: 'tab-intro',
      step: '',
      label: isEn ? 'Overview & Guide' : 'Giới Thiệu & HDSD',
      fullTitle: isEn ? 'Overview & Quick Start Guide' : 'Giới Thiệu & Hướng Dẫn Sử Dụng',
      shortLabel: isEn ? 'Overview' : 'Giới thiệu',
      icon: Info,
      memberOnly: false
    },
    {
      id: 'tab-scan',
      step: '1',
      label: isEn ? 'Textbook Scanner' : 'Quét SGK',
      fullTitle: isEn ? '1. Scan & Extract Textbook Visuals' : '1. Quét & Bóc Tách Ảnh SGK',
      shortLabel: isEn ? 'Scanner' : 'Quét SGK',
      icon: ScanLine,
      memberOnly: true
    },
    {
      id: 'tab-img-library',
      step: '2',
      label: isEn ? `Visual Library (${imageCount})` : `Thư Viện Ảnh (${imageCount})`,
      fullTitle: isEn ? `2. PE Movement Visual Library (${imageCount})` : `2. Thư Viện Ảnh SGK (${imageCount})`,
      shortLabel: isEn ? 'Visuals' : 'Thư viện',
      icon: Images,
      memberOnly: false
    },
    {
      id: 'tab-extract',
      step: '3',
      label: isEn ? 'Sample Plans' : 'Giáo Án Mẫu',
      fullTitle: isEn ? '3. Sample Lesson Plans & Direct Edit' : '3. Giáo Án Mẫu & Sửa Trực Tiếp',
      shortLabel: isEn ? 'Samples' : 'GA Mẫu',
      icon: FileSpreadsheet,
      memberOnly: true
    },
    {
      id: 'tab-library',
      step: '4',
      label: isEn ? 'Teaching Scripts' : 'Kịch Bản',
      fullTitle: isEn ? '4. PE Teaching Scripts Library' : '4. Thư Viện Kịch Bản Giảng Dạy',
      shortLabel: isEn ? 'Scripts' : 'Kịch bản',
      icon: BookOpen,
      memberOnly: false
    },
    {
      id: 'tab-generator',
      step: '5',
      label: isEn ? 'Lesson Generator' : 'Sinh Giáo Án',
      fullTitle: isEn ? '5. Generate Weekly PE Lesson Plan' : '5. Sinh Giáo Án Tuần Mới',
      shortLabel: isEn ? 'Generate' : 'Sinh GA',
      icon: Wand2,
      memberOnly: false
    },
    {
      id: 'tab-export',
      step: '6',
      label: isEn ? 'Preview & Export' : 'Xem & In Word',
      fullTitle: isEn ? '6. Preview, Export Word & Print A4' : '6. Xem Trước, Xuất Word & In A4',
      shortLabel: isEn ? 'Export' : 'Xem & In',
      icon: Printer,
      memberOnly: false
    },
    {
      id: 'tab-template-lab',
      step: '7',
      label: isEn ? 'Custom Layout Lab' : 'Thử Mẫu Riêng',
      fullTitle: isEn ? '7. Custom Lesson Plan Layout Lab' : '7. Thử Nghiệm Mẫu Giáo Án Riêng',
      shortLabel: isEn ? 'Layouts' : 'Thử mẫu',
      icon: FlaskConical,
      memberOnly: false
    },
    {
      id: 'tab-feedback',
      step: '8',
      label: isEn ? 'Feedback' : 'Góp Ý',
      fullTitle: isEn ? '8. Reviews & Feedback' : '8. Đánh Giá & Góp Ý',
      shortLabel: isEn ? 'Reviews' : 'Đánh giá',
      icon: MessageSquareHeart,
      memberOnly: false
    }
  ];
}
