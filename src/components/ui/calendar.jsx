import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function toDateOnly(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function isSameDay(a, b) {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function Calendar({
  selected,
  onSelect,
  minDate,
  maxDate,
  className,
}) {
  const initialMonth = selected
    ? new Date(selected.getFullYear(), selected.getMonth(), 1)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const [viewMonth, setViewMonth] = React.useState(initialMonth);

  React.useEffect(() => {
    if (selected) {
      setViewMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
    }
  }, [selected?.getFullYear(), selected?.getMonth()]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const today = toDateOnly(new Date());
  const minD = minDate ? toDateOnly(minDate) : null;
  const maxD = maxDate ? toDateOnly(maxDate) : null;

  const cells = [];
  for (let i = firstDayOfMonth - 1; i >= 0; i -= 1) {
    cells.push({
      date: new Date(year, month - 1, daysInPrevMonth - i),
      outside: true,
    });
  }
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({
      date: new Date(year, month, d),
      outside: false,
    });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d += 1) {
    cells.push({
      date: new Date(year, month + 1, d),
      outside: true,
    });
  }

  const monthLabel = viewMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const isDisabled = (dt) => {
    const clean = toDateOnly(dt);
    if (minD && clean < minD) return true;
    if (maxD && clean > maxD) return true;
    return false;
  };

  return (
    <div className={cn('p-3 w-[280px] select-none', className)}>
      <div className="flex items-center justify-between mb-3 px-1">
        <button
          type="button"
          onClick={() => setViewMonth(new Date(year, month - 1, 1))}
          className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/15 bg-transparent hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-semibold text-slate-900 dark:text-white">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={() => setViewMonth(new Date(year, month + 1, 1))}
          className="h-7 w-7 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-white/15 bg-transparent hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="h-8 flex items-center justify-center text-[11px] font-medium text-slate-400 dark:text-slate-500"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map(({ date, outside }, idx) => {
          const disabled = isDisabled(date);
          const isSelected = isSameDay(date, selected);
          const isToday = isSameDay(date, today);

          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onSelect?.(date)}
              className={cn(
                'h-8 w-8 mx-auto rounded-lg text-xs font-medium inline-flex items-center justify-center transition-colors',
                disabled
                  ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                  : 'cursor-pointer',
                !disabled && !isSelected && outside && 'text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10',
                !disabled && !isSelected && !outside && 'text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10',
                isToday && !isSelected && 'bg-slate-100 dark:bg-white/10 font-semibold',
                isSelected && 'bg-[#7E8056] text-white hover:bg-[#6e7049] font-semibold shadow-2xs'
              )}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
