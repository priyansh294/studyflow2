import type { PlantStage } from '../types/tracker';

interface PlantCardProps {
  stage: PlantStage;
  percent: number | null;
}

/**
 * FR-14: Original StudyFlow botanical SVG artwork growing through 7 stages
 * based on monthly completion percentage.
 */
function PlantArtwork({ stageIndex }: { stageIndex: number }) {
  return (
    <svg
      viewBox="0 0 180 155"
      className="h-36 w-auto mx-auto"
      role="img"
      aria-label={`Plant growth artwork showing stage ${stageIndex + 1} of 7`}
    >
      {/* Subtle circular botanical backdrop */}
      <circle cx="90" cy="76" r="62" fill="#f0fdfa" />
      <circle cx="90" cy="76" r="52" fill="none" stroke="#ccfbf1" strokeWidth="1.5" strokeDasharray="3 4" />

      {/* Ground shadow */}
      <ellipse cx="90" cy="142" rx="40" ry="6" fill="#e2e8f0" />

      {/* Stage 0: Seed tucked in soil */}
      {stageIndex === 0 && (
        <g>
          <ellipse cx="90" cy="109" rx="7" ry="4.5" fill="#92400e" transform="rotate(-18 90 109)" />
          <path d="M90 105 Q93 99 98 100" fill="none" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        </g>
      )}

      {/* Stage 1: Tiny sprout */}
      {stageIndex === 1 && (
        <g>
          <path d="M90 110 C90 96, 89 90, 90 84" fill="none" stroke="#0f766e" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M90 88 C78 86, 74 78, 82 75 C87 73, 90 82, 90 88 Z" fill="#14b8a6" />
          <path d="M90 88 C102 85, 105 78, 97 75 C92 73, 90 82, 90 88 Z" fill="#2dd4bf" />
        </g>
      )}

      {/* Stage 2: Seedling */}
      {stageIndex === 2 && (
        <g>
          <path d="M90 110 C90 92, 91 79, 90 66" fill="none" stroke="#0f766e" strokeWidth="4" strokeLinecap="round" />
          <path d="M90 94 C74 90, 68 80, 77 77 C84 75, 89 85, 90 94 Z" fill="#0d9488" />
          <path d="M90 88 C106 84, 112 74, 103 71 C96 69, 91 79, 90 88 Z" fill="#14b8a6" />
          <path d="M90 67 C82 60, 81 51, 90 48 C99 51, 98 60, 90 67 Z" fill="#2dd4bf" />
        </g>
      )}

      {/* Stage 3: Young Plant */}
      {stageIndex === 3 && (
        <g>
          <path d="M90 110 C90 88, 88 70, 90 52" fill="none" stroke="#0f766e" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M90 96 C69 92, 62 79, 73 74 C82 71, 88 84, 90 96 Z" fill="#0f766e" />
          <path d="M90 91 C111 87, 118 74, 107 70 C98 67, 92 80, 90 91 Z" fill="#0d9488" />
          <path d="M90 73 C73 67, 67 55, 77 52 C84 50, 89 62, 90 73 Z" fill="#14b8a6" />
          <path d="M90 68 C106 62, 112 50, 102 47 C95 45, 91 57, 90 68 Z" fill="#2dd4bf" />
          <path d="M90 53 C82 44, 83 34, 90 31 C97 34, 98 44, 90 53 Z" fill="#5eead4" />
        </g>
      )}

      {/* Stage 4: Flourishing */}
      {stageIndex === 4 && (
        <g>
          <path d="M90 110 C90 84, 90 62, 90 42" fill="none" stroke="#115e59" strokeWidth="5" strokeLinecap="round" />
          <path d="M90 95 C72 86, 62 76, 56 68" fill="none" stroke="#0f766e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M90 90 C108 82, 118 72, 124 64" fill="none" stroke="#0f766e" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="64" cy="76" rx="16" ry="9" fill="#0d9488" transform="rotate(-24 64 76)" />
          <ellipse cx="116" cy="71" rx="16" ry="9" fill="#0f766e" transform="rotate(24 116 71)" />
          <ellipse cx="68" cy="57" rx="14" ry="8" fill="#14b8a6" transform="rotate(-32 68 57)" />
          <ellipse cx="112" cy="54" rx="14" ry="8" fill="#14b8a6" transform="rotate(30 112 54)" />
          <ellipse cx="90" cy="40" rx="10" ry="15" fill="#2dd4bf" />
          <ellipse cx="78" cy="87" rx="12" ry="7" fill="#0f766e" transform="rotate(-14 78 87)" />
          <ellipse cx="102" cy="84" rx="12" ry="7" fill="#0d9488" transform="rotate(14 102 84)" />
        </g>
      )}

      {/* Stage 5: Budding */}
      {stageIndex === 5 && (
        <g>
          <path d="M90 110 C90 84, 90 60, 90 36" fill="none" stroke="#115e59" strokeWidth="5.2" strokeLinecap="round" />
          <path d="M90 94 C69 86, 58 72, 52 60" fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" />
          <path d="M90 90 C111 82, 122 68, 128 58" fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="62" cy="77" rx="18" ry="9.5" fill="#0f766e" transform="rotate(-26 62 77)" />
          <ellipse cx="118" cy="73" rx="18" ry="9.5" fill="#0d9488" transform="rotate(24 118 73)" />
          <ellipse cx="65" cy="55" rx="15" ry="8.5" fill="#14b8a6" transform="rotate(-34 65 55)" />
          <ellipse cx="115" cy="52" rx="15" ry="8.5" fill="#14b8a6" transform="rotate(34 115 52)" />
          <ellipse cx="77" cy="89" rx="13" ry="7" fill="#0d9488" transform="rotate(-10 77 89)" />
          <ellipse cx="104" cy="86" rx="13" ry="7" fill="#0f766e" transform="rotate(12 104 86)" />
          {/* Buds */}
          <circle cx="90" cy="30" r="8" fill="#f59e0b" />
          <circle cx="90" cy="27" r="4" fill="#fde68a" />
          <circle cx="53" cy="57" r="5" fill="#fb7185" />
          <circle cx="127" cy="55" r="5" fill="#fb7185" />
        </g>
      )}

      {/* Stage 6: Full Bloom */}
      {stageIndex >= 6 && (
        <g>
          <path d="M90 110 C90 84, 90 60, 90 38" fill="none" stroke="#115e59" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M90 94 C69 86, 56 72, 48 60" fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" />
          <path d="M90 90 C111 82, 124 68, 132 58" fill="none" stroke="#0f766e" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="61" cy="78" rx="19" ry="9.5" fill="#0f766e" transform="rotate(-24 61 78)" />
          <ellipse cx="119" cy="74" rx="19" ry="9.5" fill="#0d9488" transform="rotate(24 119 74)" />
          <ellipse cx="66" cy="55" rx="15" ry="8.5" fill="#14b8a6" transform="rotate(-32 66 55)" />
          <ellipse cx="114" cy="52" rx="15" ry="8.5" fill="#14b8a6" transform="rotate(32 114 52)" />
          {/* Main blossom */}
          <g transform="translate(90 32)">
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <ellipse
                key={angle}
                cx="0"
                cy="-11"
                rx="6.5"
                ry="10"
                fill={angle % 120 === 0 ? '#fb7185' : '#fda4af'}
                transform={`rotate(${angle})`}
              />
            ))}
            <circle cx="0" cy="0" r="7" fill="#f59e0b" />
            <circle cx="-1.5" cy="-1.5" r="2.2" fill="#fef3c7" />
          </g>
          {/* Side flowers */}
          <g transform="translate(49 58)">
            <circle cx="0" cy="0" r="6" fill="#38bdf8" />
            <circle cx="0" cy="0" r="2.5" fill="#fef3c7" />
          </g>
          <g transform="translate(131 56)">
            <circle cx="0" cy="0" r="6" fill="#a78bfa" />
            <circle cx="0" cy="0" r="2.5" fill="#fef3c7" />
          </g>
          {/* Sparkles */}
          <path d="M126 24 L128 29 L133 31 L128 33 L126 38 L124 33 L119 31 L124 29 Z" fill="#f59e0b" />
          <path d="M54 27 L55.5 30.5 L59 32 L55.5 33.5 L54 37 L52.5 33.5 L49 32 L52.5 30.5 Z" fill="#0d9488" />
        </g>
      )}

      {/* Terracotta-meets-StudyFlow teal ceramic pot */}
      <g>
        <ellipse cx="90" cy="110" rx="34" ry="6" fill="#5b3a29" />
        <path d="M58 110 L122 110 L114 140 C113 142 111 143 108 143 L72 143 C69 143 67 142 66 140 Z" fill="#0f766e" />
        <rect x="53" y="106" width="74" height="9" rx="4.5" fill="#0d9488" />
        <path d="M68 123 L112 123" stroke="#5eead4" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
      </g>
    </svg>
  );
}

export function PlantCard({ stage, percent }: PlantCardProps) {
  const displayPct = percent ?? 0;

  return (
    <section
      aria-label={`Progress plant: ${stage.name}, stage ${stage.index + 1} of 7`}
      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs"
    >
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-sm font-bold text-slate-900 font-display">Study Plant</h2>
        <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
          Stage {stage.index + 1}/7
        </span>
      </div>

      <PlantArtwork stageIndex={stage.index} />

      <div className="mt-1 text-center">
        <p className="text-base font-bold text-slate-900 font-display">{stage.name}</p>
        <p className="mt-0.5 text-xs text-slate-600">{stage.description}</p>
      </div>

      <div className="mt-3">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 mb-1">
          <span>Monthly growth</span>
          <span className="tabular-nums font-semibold text-teal-800">
            {percent === null ? '—' : `${displayPct}%`}
            {stage.nextThreshold !== null && percent !== null
              ? ` · Next at ${stage.nextThreshold}%`
              : ''}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
          <div
            className="h-full rounded-full bg-teal-600 transition-all duration-500"
            style={{ width: `${Math.min(100, displayPct)}%` }}
          />
        </div>
      </div>
    </section>
  );
}
