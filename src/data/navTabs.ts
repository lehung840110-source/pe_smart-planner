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

export interface WorkspaceNavTab {
  id: string;
  step: string;
  label: string;
  fullTitle: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  memberOnly: boolean;
}

export function getWorkspaceNavTabs(imageCount: number): WorkspaceNavTab[] {
  return [
    {
      id: 'tab-intro',
      step: '',
      label: 'Giới Thiệu & HDSD',
      fullTitle: 'Giới Thiệu & Hướng Dẫn Sử Dụng',
      shortLabel: 'Giới thiệu',
      icon: Info,
      memberOnly: false
    },
    {
      id: 'tab-scan',
      step: '1',
      label: 'Quét SGK',
      fullTitle: '1. Quét & Bóc Tách Ảnh SGK',
      shortLabel: 'Quét SGK',
      icon: ScanLine,
      memberOnly: true
    },
    {
      id: 'tab-img-library',
      step: '2',
      label: `Thư Viện Ảnh (${imageCount})`,
      fullTitle: `2. Thư Viện Ảnh SGK (${imageCount})`,
      shortLabel: 'Thư viện',
      icon: Images,
      memberOnly: false
    },
    {
      id: 'tab-extract',
      step: '3',
      label: 'Giáo Án Mẫu',
      fullTitle: '3. Giáo Án Mẫu & Sửa Trực Tiếp',
      shortLabel: 'GA Mẫu',
      icon: FileSpreadsheet,
      memberOnly: true
    },
    {
      id: 'tab-library',
      step: '4',
      label: 'Kịch Bản',
      fullTitle: '4. Thư Viện Kịch Bản Giảng Dạy',
      shortLabel: 'Kịch bản',
      icon: BookOpen,
      memberOnly: false
    },
    {
      id: 'tab-generator',
      step: '5',
      label: 'Sinh Giáo Án',
      fullTitle: '5. Sinh Giáo Án Tuần Mới',
      shortLabel: 'Sinh GA',
      icon: Wand2,
      memberOnly: false
    },
    {
      id: 'tab-export',
      step: '6',
      label: 'Xem & In Word',
      fullTitle: '6. Xem Trước, Xuất Word & In A4',
      shortLabel: 'Xem & In',
      icon: Printer,
      memberOnly: false
    },
    {
      id: 'tab-template-lab',
      step: '7',
      label: 'Thử Mẫu Riêng',
      fullTitle: '7. Thử Nghiệm Mẫu Giáo Án Riêng',
      shortLabel: 'Thử mẫu',
      icon: FlaskConical,
      memberOnly: false
    },
    {
      id: 'tab-feedback',
      step: '8',
      label: 'Góp Ý',
      fullTitle: '8. Đánh Giá & Góp Ý',
      shortLabel: 'Đánh giá',
      icon: MessageSquareHeart,
      memberOnly: false
    }
  ];
}
