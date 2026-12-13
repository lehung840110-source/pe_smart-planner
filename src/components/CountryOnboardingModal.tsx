import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Globe,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Upload,
  X
} from 'lucide-react';
import {
  CountryCurriculumUnit,
  SEA_PE_CURRICULA,
  SeaCountryCode,
  SeaCountryCurriculum
} from '../data/seaPeCurricula';
import { EnglishPeLevel } from '../data/englishPeCurriculum';

interface CountryOnboardingModalProps {
  isOpen: boolean;
  currentCountryCode: SeaCountryCode | null;
  canDismiss?: boolean;
  onSelectCountry: (country: SeaCountryCurriculum) => void;
  onClose: () => void;
}

function detectSuggestedCountryCode(): SeaCountryCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Singapore') return 'sg';
    if (tz === 'Asia/Manila') return 'ph';
    if (tz === 'Asia/Kuala_Lumpur' || tz === 'Asia/Kuching') return 'my';
    if (
      tz === 'Asia/Jakarta' ||
      tz === 'Asia/Makassar' ||
      tz === 'Asia/Jayapura' ||
      tz === 'Asia/Pontianak'
    ) {
      return 'id';
    }
    if (tz === 'Asia/Bangkok') return 'th';
    if (tz === 'Asia/Brunei') return 'bn';
    if (tz === 'Asia/Phnom_Penh') return 'kh';
    if (tz === 'Asia/Vientiane') return 'la';
  } catch {
    // ignore Intl errors
  }
  return 'intl';
}

export const CountryOnboardingModal: React.FC<CountryOnboardingModalProps> = ({
  isOpen,
  currentCountryCode,
  canDismiss = true,
  onSelectCountry,
  onClose
}) => {
  const [selectedCode, setSelectedCode] = useState<SeaCountryCode>(
    () => currentCountryCode || detectSuggestedCountryCode()
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedCode(currentCountryCode || detectSuggestedCountryCode());
    }
  }, [isOpen, currentCountryCode]);

  if (!isOpen) return null;

  const activeCountry =
    SEA_PE_CURRICULA.find((c) => c.code === selectedCode) || SEA_PE_CURRICULA[0];

  const handleConfirm = () => {
    onSelectCountry(activeCountry);
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto no-print"
      onClick={() => {
        if (canDismiss) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/90 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-blue-700">
                PE SmartPlan 2.0 International · Southeast Asia &amp; Global Curricula
              </p>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                Where do you teach Physical Education?
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Select your country to immediately load your national PE syllabus, grade system, fitness test standards, and ready-to-teach units.
              </p>
            </div>
          </div>
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close country selector"
              className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Country Selection Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SEA_PE_CURRICULA.map((country) => {
              const isSelected = country.code === selectedCode;
              return (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => setSelectedCode(country.code)}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/15'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="text-2xl leading-none shrink-0 mt-0.5 select-none"
                      aria-hidden="true"
                    >
                      {country.flag}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold text-slate-900 truncate">
                        {country.name}
                      </div>
                      <div className="text-[11.5px] font-semibold text-blue-700 truncate mt-0.5">
                        {country.curriculumShort}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {country.gradeSystem.primary} · {country.termStructure}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 border ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Selected Country Curriculum Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                  {activeCountry.flag}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                    {activeCountry.curriculumName}
                  </h3>
                  <p className="text-xs text-slate-600 truncate">
                    {activeCountry.ministryName} · {activeCountry.typicalDuration}
                  </p>
                </div>
              </div>
              <div className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                {activeCountry.gradeSystem.primary} / {activeCountry.gradeSystem.middle}
              </div>
            </div>

            <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
              {activeCountry.overviewSummary}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
              <div>
                <div className="font-bold text-slate-800 mb-1">Official Curriculum Strands</div>
                <div className="text-slate-600 leading-relaxed">
                  {activeCountry.strands.map((s) => s.title).join(' · ')}
                </div>
              </div>
              <div>
                <div className="font-bold text-slate-800 mb-1">
                  National Fitness Standard &amp; Signature Sports
                </div>
                <div className="text-slate-600 leading-relaxed">
                  {activeCountry.fitnessStandard.split('(')[0].trim()} ·{' '}
                  {activeCountry.signatureSports.slice(0, 4).join(', ')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-6 py-4 border-t border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>You can switch countries or upload your own school syllabus anytime.</span>
          </div>
          <div className="flex items-center justify-end gap-2.5">
            {canDismiss && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer transition whitespace-nowrap"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleConfirm}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer transition whitespace-nowrap"
            >
              <span>Start With {activeCountry.shortName} Curriculum</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * REUSABLE NATIONAL PE CURRICULUM HUB PANEL (Shown in EN Overview & Planner)
 * ============================================================================ */

interface SeaCurriculumHubPanelProps {
  country: SeaCountryCurriculum;
  activeLevel: EnglishPeLevel;
  onChangeCountryClick: () => void;
  onLoadUnitIntoPlanner: (unit: CountryCurriculumUnit, level: EnglishPeLevel) => void;
  onOpenUploadLibrary?: () => void;
  compact?: boolean;
}

export const SeaCurriculumHubPanel: React.FC<SeaCurriculumHubPanelProps> = ({
  country,
  activeLevel,
  onChangeCountryClick,
  onLoadUnitIntoPlanner,
  onOpenUploadLibrary,
  compact = false
}) => {
  const [selectedLevel, setSelectedLevel] = useState<EnglishPeLevel>(activeLevel);

  useEffect(() => {
    setSelectedLevel(activeLevel);
  }, [activeLevel]);

  const levelUnits = country.units[selectedLevel] || country.units.primary;

  return (
    <section className="rounded-2xl bg-white border border-slate-200 shadow-2xs overflow-hidden">
      {/* Top Bar */}
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="text-3xl leading-none shrink-0 mt-0.5 select-none" aria-hidden="true">
            {country.flag}
          </span>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-blue-700">
              {country.ministryName} · {country.termStructure} · {country.typicalDuration}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight mt-0.5">
              {country.curriculumName}
            </h2>
            {!compact && (
              <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
                {country.overviewSummary}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onChangeCountryClick}
            className="h-9 px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>Change Country</span>
          </button>
          {onOpenUploadLibrary && (
            <button
              type="button"
              onClick={onOpenUploadLibrary}
              className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Syllabus / Visuals</span>
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-4">
        {/* Curriculum Metadata Strip (Clean unboxed typography per design system) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-4 border-b border-slate-100 text-xs">
          <div>
            <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
              <span>National Grade Levels</span>
            </div>
            <div className="text-slate-600 leading-relaxed">
              {country.gradeSystem.primary} · {country.gradeSystem.middle} · {country.gradeSystem.high}
            </div>
          </div>
          <div>
            <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
              <span>National Fitness Benchmark</span>
            </div>
            <div className="text-slate-600 leading-relaxed">{country.fitnessStandard}</div>
          </div>
          <div>
            <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              <span>Featured Sports &amp; Heritage Games</span>
            </div>
            <div className="text-slate-600 leading-relaxed">
              {country.signatureSports.join(' · ')}
            </div>
          </div>
        </div>

        {/* Official Strands (Full View) */}
        {!compact && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {country.strands.map((strand) => (
              <div
                key={strand.code}
                className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-3.5 space-y-1"
              >
                <div className="text-[11px] font-bold text-blue-700 tabular-nums">
                  {strand.code}
                </div>
                <div className="text-xs font-extrabold text-slate-900 leading-snug">
                  {strand.title}
                </div>
                <p className="text-[11.5px] text-slate-600 leading-relaxed">
                  {strand.description}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Interactive Level Tabs & Clickable Ready-to-Teach National Units */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Ready-to-Teach {country.shortName} Curriculum Units
              </h3>
              <p className="text-xs text-slate-500">
                Click any unit below to generate a complete lesson plan aligned to {country.curriculumShort}.
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 self-start">
              {(
                [
                  { id: 'primary', label: country.gradeSystem.primary },
                  { id: 'middle', label: country.gradeSystem.middle },
                  { id: 'high', label: country.gradeSystem.high }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedLevel(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11.5px] font-bold transition cursor-pointer whitespace-nowrap ${
                    selectedLevel === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {levelUnits.map((unit) => (
              <div
                key={unit.id}
                className="rounded-xl border border-slate-200 bg-white hover:border-blue-300 p-4 flex flex-col justify-between gap-3 transition"
              >
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500">
                    {unit.weekRange} · {unit.strand}
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                    {unit.unitTitle}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong className="text-slate-800">Lesson:</strong> {unit.lessonTitle}
                  </p>
                  <p className="text-[11.5px] text-slate-500 leading-relaxed">
                    <strong className="text-slate-700">Game:</strong> {unit.activeGame} ·{' '}
                    <span className="tabular-nums">{unit.durationMin} min</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onLoadUnitIntoPlanner(unit, selectedLevel)}
                  className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <span>Load Into Lesson Planner</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
