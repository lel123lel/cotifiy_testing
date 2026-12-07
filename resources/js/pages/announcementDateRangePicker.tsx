import { useState } from 'react';

type AnnouncementDateRangePickerProps = {
    startDate: string;
    endDate: string;
    onChange: (startDate: string, endDate: string) => void;
    disablePastDates?: boolean;
    fixedStartDate?: string;
};

const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const parseDateValue = (value: string) => {
    if (!value) return null;

    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
};

const formatDateValue = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const formatDisplayDate = (value: string) => {
    const date = parseDateValue(value);
    return date?.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) ?? '';
};

export default function AnnouncementDateRangePicker({
    startDate,
    endDate,
    onChange,
    disablePastDates = false,
    fixedStartDate,
}: AnnouncementDateRangePickerProps) {
    const [visibleMonth, setVisibleMonth] = useState(() => {
        const initialDate = parseDateValue(startDate) ?? new Date();
        return new Date(initialDate.getFullYear(), initialDate.getMonth(), 1);
    });

    const year = visibleMonth.getFullYear();
    const month = visibleMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const calendarDays: (number | null)[] = [
        ...Array.from({ length: firstWeekday }, () => null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
    const today = formatDateValue(new Date());
    const [todayYear, todayMonth] = today.split('-').map(Number);
    const isPreviousMonthDisabled = disablePastDates
        && (year < todayYear || (year === todayYear && month < todayMonth));
    const rangeDescription = startDate
        ? endDate
            ? `${formatDisplayDate(startDate)} – ${formatDisplayDate(endDate)}`
            : `${formatDisplayDate(startDate)} – Choose end date`
        : 'Choose start date';

    const selectDate = (date: string) => {
        if (disablePastDates && date < today) return;

        if (fixedStartDate) {
            if (date < fixedStartDate) return;
            onChange(fixedStartDate, date);
            return;
        }

        if (!startDate || endDate) {
            onChange(date, '');
            return;
        }

        onChange(date < startDate ? date : startDate, date < startDate ? startDate : date);
    };

    return (
        <div>
            <div className="mb-2 flex items-center justify-between">
                <button
                    type="button"
                    aria-label="Previous month"
                    disabled={isPreviousMonthDisabled}
                    onClick={() => setVisibleMonth(new Date(year, month - 1, 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                >
                    <i className="fa-solid fa-chevron-left text-xs" aria-hidden="true"></i>
                </button>
                <h4 className="text-sm font-bold text-slate-800">
                    {visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                </h4>
                <button
                    type="button"
                    aria-label="Next month"
                    onClick={() => setVisibleMonth(new Date(year, month + 1, 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                    <i className="fa-solid fa-chevron-right text-xs" aria-hidden="true"></i>
                </button>
            </div>
            <div role="group" aria-label={visibleMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} className="grid grid-cols-7 gap-1">
                {weekdays.map((weekday) => (
                    <div key={weekday} className="py-1 text-center text-[10px] font-bold text-slate-400">
                        {weekday}
                    </div>
                ))}
                {calendarDays.map((day, index) => {
                    if (day === null) {
                        return <span key={`blank-${index}`} aria-hidden="true" className="aspect-square" />;
                    }

                    const value = formatDateValue(new Date(year, month, day));
                    const isRangeEndpoint = value === startDate || value === endDate;
                    const isInRange = startDate && endDate && value > startDate && value < endDate;
                    const isToday = value === today;
                    const isDisabled = (disablePastDates && value < today)
                        || (fixedStartDate !== undefined && value < fixedStartDate);

                    return (
                        <button
                            key={value}
                            type="button"
                            aria-label={new Date(year, month, day).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                            aria-pressed={isRangeEndpoint}
                            aria-current={isToday ? 'date' : undefined}
                            disabled={isDisabled}
                            onClick={() => selectDate(value)}
                            className={`aspect-square rounded-lg text-xs transition-colors ${
                                isDisabled
                                    ? 'cursor-not-allowed text-slate-300'
                                    : isRangeEndpoint
                                    ? 'bg-blue-600 font-bold text-white'
                                    : isInRange
                                        ? 'bg-blue-50 text-blue-800'
                                        : `text-slate-700 hover:bg-slate-100 ${isToday ? 'font-bold ring-1 ring-blue-300' : ''}`
                            }`}
                        >
                            {day}
                        </button>
                    );
                })}
            </div>
            <p aria-live="polite" className="mt-2 min-h-5 text-center text-xs font-medium text-slate-600">
                {rangeDescription}
            </p>
        </div>
    );
}
