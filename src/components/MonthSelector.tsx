import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { getMonthNames } from '../lib/dates';

interface MonthSelectorProps {
  year: number;
  monthIndex: number;
  isCurrentMonth: boolean;
  onChange: (year: number, monthIndex: number) => void;
  onJumpToday: () => void;
}

export function MonthSelector({
  year,
  monthIndex,
  isCurrentMonth,
  onChange,
  onJumpToday,
}: MonthSelectorProps) {
  const monthNames = getMonthNames();
  const years = Array.from({ length: 7 }, (_, i) => year - 3 + i);

  const goPrev = () => {
    if (monthIndex === 0) onChange(year - 1, 11);
    else onChange(year, monthIndex - 1);
  };

  const goNext = () => {
    if (monthIndex === 11) onChange(year + 1, 0);
    else onChange(year, monthIndex + 1);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white shadow-xs">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous month"
          className="flex h-10 w-10 items-center justify-center rounded-l-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1 px-2">
          <Calendar className="h-4 w-4 text-teal-700 hidden sm:block" aria-hidden="true" />
          <label htmlFor="sf-month-select" className="sr-only">
            Select month
          </label>
          <select
            id="sf-month-select"
            value={monthIndex}
            onChange={(e) => onChange(year, Number(e.target.value))}
            className="bg-transparent py-2 pr-1 text-sm sm:text-base font-bold text-slate-900 font-display focus:outline-none cursor-pointer"
          >
            {monthNames.map((name, idx) => (
              <option key={name} value={idx}>
                {name}
              </option>
            ))}
          </select>

          <label htmlFor="sf-year-select" className="sr-only">
            Select year
          </label>
          <select
            id="sf-year-select"
            value={year}
            onChange={(e) => onChange(Number(e.target.value), monthIndex)}
            className="bg-transparent py-2 text-sm sm:text-base font-bold text-slate-700 font-display focus:outline-none cursor-pointer"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={goNext}
          aria-label="Next month"
          className="flex h-10 w-10 items-center justify-center rounded-r-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {!isCurrentMonth && (
        <button
          type="button"
          onClick={onJumpToday}
          className="rounded-xl border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900 hover:bg-teal-100 transition-colors cursor-pointer"
        >
          Back to Today
        </button>
      )}
    </div>
  );
}
