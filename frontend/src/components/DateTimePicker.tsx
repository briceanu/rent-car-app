import { useState, useRef, useEffect } from "react";
import { FiCalendar, FiChevronDown, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "./DateTimePicker.css";

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function generateTimeSlots(): string[] {
    const slots: string[] = [];
    for (let h = 0; h < 24; h++) {
        for (let m = 0; m < 60; m += 30) {
            slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
        }
    }
    return slots;
}

const TIME_SLOTS = generateTimeSlots();

function daysInMonth(year: number, month: number) {
    return new Date(year, month + 1, 0).getDate();
}

function firstDayOfMonth(year: number, month: number) {
    const d = new Date(year, month, 1).getDay();
    return d === 0 ? 6 : d - 1; // Monday = 0
}

interface Props {
    label: string;
    value: string;               // "YYYY-MM-DDTHH:mm"
    onChange: (val: string) => void;
    minDate?: string;            // "YYYY-MM-DD"
}

const DateTimePicker = ({ label, value, onChange, minDate }: Props) => {
    const today = new Date();
    const [open, setOpen] = useState(false);
    const [viewYear, setViewYear] = useState(today.getFullYear());
    const [viewMonth, setViewMonth] = useState(today.getMonth());

    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [selectedTime, setSelectedTime] = useState("10:00");

    const ref = useRef<HTMLDivElement>(null);
    const timeListRef = useRef<HTMLDivElement>(null);

    // Parse value on mount
    useEffect(() => {
        if (value) {
            const [datePart, timePart] = value.split("T");
            setSelectedDate(datePart);
            if (timePart) setSelectedTime(timePart.slice(0, 5));
            const d = new Date(datePart);
            setViewYear(d.getFullYear());
            setViewMonth(d.getMonth());
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Close on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    // Scroll to selected time when opening
    useEffect(() => {
        if (open && timeListRef.current) {
            const active = timeListRef.current.querySelector(".dtp-time-slot--active");
            if (active) {
                active.scrollIntoView({ block: "center" });
            }
        }
    }, [open]);

    const emit = (date: string, time: string) => {
        onChange(`${date}T${time}:00`);
    };

    const handleDayClick = (day: number) => {
        const mm = String(viewMonth + 1).padStart(2, "0");
        const dd = String(day).padStart(2, "0");
        const dateStr = `${viewYear}-${mm}-${dd}`;
        setSelectedDate(dateStr);
        emit(dateStr, selectedTime);
    };

    const handleTimeClick = (time: string) => {
        setSelectedTime(time);
        if (selectedDate) {
            emit(selectedDate, time);
        }
    };

    const prevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear(viewYear - 1);
        } else {
            setViewMonth(viewMonth - 1);
        }
    };

    const nextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear(viewYear + 1);
        } else {
            setViewMonth(viewMonth + 1);
        }
    };

    const totalDays = daysInMonth(viewYear, viewMonth);
    const startDay = firstDayOfMonth(viewYear, viewMonth);

    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const isDisabled = (day: number) => {
        const mm = String(viewMonth + 1).padStart(2, "0");
        const dd = String(day).padStart(2, "0");
        const dateStr = `${viewYear}-${mm}-${dd}`;
        if (dateStr < todayStr) return true;
        if (minDate && dateStr < minDate) return true;
        return false;
    };

    const displayValue = selectedDate
        ? `${selectedDate.split("-").reverse().join("/")} ${selectedTime}`
        : "";

    return (
        <div className="dtp-wrapper" ref={ref}>
            <label className="dtp-label">{label}</label>
            <button type="button" className="dtp-trigger" onClick={() => setOpen(!open)}>
                <FiCalendar className="dtp-trigger-icon" size={18} />
                <span className={displayValue ? "dtp-trigger-text" : "dtp-trigger-text dtp-trigger-placeholder"}>
                    {displayValue || "Select date & time"}
                </span>
                <FiChevronDown className="dtp-trigger-chevron" size={14} />
            </button>

            {open && (
                <div className="dtp-dropdown">
                    <div className="dtp-calendar">
                        <div className="dtp-nav">
                            <button type="button" onClick={prevMonth} className="dtp-nav-btn">
                                <FiChevronLeft size={16} />
                            </button>
                            <span className="dtp-nav-title">{MONTHS[viewMonth]} {viewYear}</span>
                            <button type="button" onClick={nextMonth} className="dtp-nav-btn">
                                <FiChevronRight size={16} />
                            </button>
                        </div>

                        <div className="dtp-days-header">
                            {DAYS.map((d) => <span key={d} className="dtp-day-name">{d}</span>)}
                        </div>

                        <div className="dtp-days-grid">
                            {Array.from({ length: startDay }).map((_, i) => (
                                <span key={`e-${i}`} className="dtp-day dtp-day--empty" />
                            ))}
                            {Array.from({ length: totalDays }).map((_, i) => {
                                const day = i + 1;
                                const mm = String(viewMonth + 1).padStart(2, "0");
                                const dd = String(day).padStart(2, "0");
                                const dateStr = `${viewYear}-${mm}-${dd}`;
                                const disabled = isDisabled(day);
                                const isSelected = dateStr === selectedDate;
                                const isToday = dateStr === todayStr;

                                return (
                                    <button
                                        type="button"
                                        key={day}
                                        className={
                                            `dtp-day` +
                                            (isSelected ? " dtp-day--selected" : "") +
                                            (isToday && !isSelected ? " dtp-day--today" : "") +
                                            (disabled ? " dtp-day--disabled" : "")
                                        }
                                        disabled={disabled}
                                        onClick={() => handleDayClick(day)}
                                    >
                                        {day}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="dtp-time">
                        <span className="dtp-time-title">Time</span>
                        <div className="dtp-time-list" ref={timeListRef}>
                            {TIME_SLOTS.map((t) => (
                                <button
                                    type="button"
                                    key={t}
                                    className={`dtp-time-slot${t === selectedTime ? " dtp-time-slot--active" : ""}`}
                                    onClick={() => handleTimeClick(t)}
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DateTimePicker;
