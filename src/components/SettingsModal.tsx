import React, { useState, useEffect } from 'react';
import { X, Check, School, Award } from 'lucide-react';
import { SchoolSettings } from '../types/gdtc';
import { useLanguage } from '../contexts/LanguageContext';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: SchoolSettings;
  onSave: (newSettings: SchoolSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSave,
}) => {
  const { bi } = useLanguage();
  const [form, setForm] = useState<SchoolSettings>(settings);

  useEffect(() => {
    if (isOpen) {
      setForm({
        schoolName: settings.schoolName ?? '',
        departmentName: settings.departmentName ?? '',
        schoolYear: settings.schoolYear ?? '',
        teacherName: settings.teacherName ?? '',
        approverPrincipal: settings.approverPrincipal ?? '',
        approverHead: settings.approverHead ?? '',
      });
    }
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      schoolName: form.schoolName.trim(),
      departmentName: form.departmentName.trim(),
      schoolYear: form.schoolYear.trim(),
      teacherName: form.teacherName.trim(),
      approverPrincipal: form.approverPrincipal.trim(),
      approverHead: form.approverHead.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <School className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-base">
              {bi('Cài Đặt Thông Tin Đơn Vị & Giáo Viên', 'School & PE Educator Profile')}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {bi('Tên Đơn Vị / Cơ Quan / Trường Học', 'School / Institution Name')}
            </label>
            <input
              type="text"
              value={form.schoolName}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              className="w-full border border-slate-300 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none"
              placeholder={bi('Nhập tên trường / cơ quan (hoặc để trống)', 'Enter school or district name (optional)')}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {bi('Tổ Chuyên Môn', 'Department / Team')}
              </label>
              <input
                type="text"
                value={form.departmentName}
                onChange={(e) => setForm({ ...form, departmentName: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none"
                placeholder={bi('VD: TỔ CHUYÊN MÔN', 'e.g. Physical Education Dept.')}
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {bi('Năm Học', 'Academic Year')}
              </label>
              <input
                type="text"
                value={form.schoolYear}
                onChange={(e) => setForm({ ...form, schoolYear: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none"
                placeholder={bi('VD: 2026 - 2027', 'e.g. 2026 - 2027')}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-slate-700">
                {bi('Họ & Tên Giáo Viên Soạn', 'PE Teacher Full Name')}
              </label>
              {form.teacherName && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, teacherName: '' })}
                  className="text-[11px] text-rose-600 hover:underline font-semibold"
                >
                  {bi('Xóa tên', 'Clear')}
                </button>
              )}
            </div>
            <input
              type="text"
              value={form.teacherName}
              onChange={(e) => setForm({ ...form, teacherName: e.target.value })}
              className="w-full border border-slate-300 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none font-semibold text-blue-900"
              placeholder={bi('Nhập họ tên giáo viên (hoặc để trống)', 'Enter teacher name (optional)')}
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <p className="font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-500" />{' '}
              {bi(
                'Cán Bộ Duyệt Giáo Án (có thể xóa trống nếu tự ký tay)',
                'Lesson Plan Approvers (leave blank to sign by hand)'
              )}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-600">
                    {bi('Ban Giám Hiệu / P.Hiệu trưởng', 'Principal / Vice Principal')}
                  </label>
                  {form.approverPrincipal && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, approverPrincipal: '' })}
                      className="text-[10.5px] text-rose-600 hover:underline font-semibold"
                    >
                      {bi('Xóa', 'Clear')}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={form.approverPrincipal}
                  onChange={(e) => setForm({ ...form, approverPrincipal: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none"
                  placeholder={bi('Để trống nếu không in tên', 'Leave blank to omit name')}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-600">
                    {bi('Tổ Trưởng Chuyên Môn', 'Department Chair / Lead')}
                  </label>
                  {form.approverHead && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, approverHead: '' })}
                      className="text-[10.5px] text-rose-600 hover:underline font-semibold"
                    >
                      {bi('Xóa', 'Clear')}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={form.approverHead}
                  onChange={(e) => setForm({ ...form, approverHead: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none"
                  placeholder={bi('Để trống nếu không in tên', 'Leave blank to omit name')}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 font-medium hover:bg-slate-50 transition"
            >
              {bi('Hủy', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs transition"
            >
              <Check className="w-4 h-4" /> {bi('Lưu Thiết Lập', 'Save Profile')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
