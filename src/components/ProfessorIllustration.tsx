import React from 'react';
import type { ModuleId } from '../types/school';
import { useLanguage } from '../i18n/LanguageContext';
import type { Translations } from '../i18n/translations';

interface BoardItem {
  id: ModuleId;
  labelKey: keyof Translations;
}

const BOARD_ITEMS: BoardItem[] = [
  { id: 'student-search', labelKey: 'studentSearch' },
  { id: 'file-sorting', labelKey: 'fileSorting' },
  { id: 'student-stats', labelKey: 'studentStats' },
  { id: 'absence-stats', labelKey: 'absenceStats' },
  { id: 'file-requests', labelKey: 'fileRequests' },
  { id: 'file-transfers', labelKey: 'fileTransfers' },
  { id: 'staff-absence', labelKey: 'staffAbsence' },
  { id: 'conduct-score', labelKey: 'conductScore' },
  { id: 'massar-codes-print', labelKey: 'massarCodesPrint' },
];

export const ProfessorIllustration: React.FC<{
  className?: string;
  onSelectModule?: (id: ModuleId) => void;
}> = ({ className = '', onSelectModule }) => {
  const { t } = useLanguage();
  return (
    <svg
      viewBox="0 0 280 260"
      className={className}
      role="img"
      aria-label="رسم توضيحي لمهام الحراسة العامة"
    >
      {/* Tilted clipboard / wooden menu frame */}
      <g transform="translate(86, 8) rotate(-3)">
        <rect
          x="0"
          y="0"
          width="162"
          height="220"
          rx="8"
          fill="#8c5828"
          stroke="#2d1a0a"
          strokeWidth="2.5"
        />
        <rect
          x="8"
          y="10"
          width="146"
          height="200"
          rx="4"
          fill="#6e3f19"
          stroke="#3b2009"
          strokeWidth="1.5"
        />
        {BOARD_ITEMS.map((item, idx) => {
          const y = 16 + idx * 21.5;
          const label = t(item.labelKey);
          return (
            <g
              key={item.id}
              transform={`translate(14, ${y})`}
              onClick={() => onSelectModule?.(item.id)}
              className={onSelectModule ? 'cursor-pointer group' : ''}
            >
              <title>{label}</title>
              <rect
                x="0"
                y="0"
                width="134"
                height="17.5"
                rx="3"
                fill="#f8fafc"
                stroke="#1e293b"
                strokeWidth="1.4"
                className={onSelectModule ? 'group-hover:fill-amber-100 transition-colors' : ''}
              />
              <text
                x="67"
                y="12.2"
                textAnchor="middle"
                fontSize="8.8"
                fontWeight="700"
                fill="#111827"
                fontFamily="Cairo, Tajawal, Arial, sans-serif"
              >
                {label}
              </text>
            </g>
          );
        })}
      </g>

      {/* Cartoon character standing in front-left of the board */}
      <g transform="translate(8, 22)">
        {/* Red sneakers */}
        <path
          d="M50 220 C48 214, 68 213, 74 220 L76 226 L46 226 Z"
          fill="#dc2626"
          stroke="#111827"
          strokeWidth="2"
        />
        <path
          d="M72 222 C74 215, 96 214, 102 221 L104 228 L72 228 Z"
          fill="#dc2626"
          stroke="#111827"
          strokeWidth="2"
        />
        <rect x="46" y="224" width="30" height="4" rx="1.5" fill="#ffffff" stroke="#111827" strokeWidth="1.2" />
        <rect x="72" y="226" width="32" height="4" rx="1.5" fill="#ffffff" stroke="#111827" strokeWidth="1.2" />

        {/* Trousers */}
        <path d="M52 168 L50 218 L66 218 L68 178 L75 178 L78 219 L94 219 L90 168 Z" fill="#fef08a" stroke="#111827" strokeWidth="2" />

        {/* Coat body */}
        <path
          d="M42 98 C35 122, 34 155, 36 184 L96 184 C98 152, 95 122, 86 98 Z"
          fill="#fde047"
          stroke="#111827"
          strokeWidth="2"
        />
        {/* Inner shirt & tie */}
        <path d="M58 98 L72 98 L65 124 Z" fill="#ffffff" stroke="#111827" strokeWidth="1.5" />
        <path d="M63 102 L67 102 L68 122 L65 126 L62 122 Z" fill="#2563eb" stroke="#111827" strokeWidth="1.2" />

        {/* Coat pocket */}
        <rect x="45" y="138" width="16" height="16" rx="2" fill="#facc15" stroke="#111827" strokeWidth="1.5" />

        {/* Pointing right hand touching the board */}
        <path
          d="M84 114 C96 116, 104 112, 114 106 C118 104, 122 108, 118 112 C110 120, 96 128, 82 128 Z"
          fill="#fde047"
          stroke="#111827"
          strokeWidth="2"
        />
        <circle cx="118" cy="107" r="6.5" fill="#fdba74" stroke="#111827" strokeWidth="1.6" />

        {/* Left hand */}
        <path
          d="M42 104 C28 118, 28 144, 44 154 L50 148 C39 140, 40 124, 48 112 Z"
          fill="#fde047"
          stroke="#111827"
          strokeWidth="2"
        />
        <circle cx="48" cy="153" r="6.5" fill="#fdba74" stroke="#111827" strokeWidth="1.6" />

        {/* Head & face */}
        <ellipse cx="64" cy="64" rx="24" ry="27" fill="#fdba74" stroke="#111827" strokeWidth="2" />
        {/* Ear */}
        <ellipse cx="39" cy="66" rx="5.5" ry="7.5" fill="#fdba74" stroke="#111827" strokeWidth="1.8" />
        {/* White/grey hair */}
        <path
          d="M39 58 C34 40, 48 26, 67 28 C82 30, 90 42, 86 52 C80 42, 54 42, 43 58 Z"
          fill="#e2e8f0"
          stroke="#111827"
          strokeWidth="1.8"
        />
        {/* Big cartoon nose */}
        <ellipse cx="81" cy="64" rx="9" ry="7" fill="#fb923c" stroke="#111827" strokeWidth="1.8" />
        {/* Glasses */}
        <circle cx="64" cy="57" r="9" fill="#ffffff" stroke="#111827" strokeWidth="2" />
        <circle cx="80" cy="56" r="8" fill="#ffffff" stroke="#111827" strokeWidth="2" />
        <line x1="39" y1="60" x2="55" y2="57" stroke="#111827" strokeWidth="2" />
        <circle cx="66" cy="57" r="2.5" fill="#111827" />
        <circle cx="82" cy="56" r="2.5" fill="#111827" />
        {/* White mustache & smile */}
        <path
          d="M52 77 C60 70, 74 71, 86 77 C80 83, 60 83, 52 77 Z"
          fill="#f8fafc"
          stroke="#111827"
          strokeWidth="1.6"
        />
        <path d="M58 84 Q68 90 77 83" fill="none" stroke="#111827" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    </svg>
  );
};
