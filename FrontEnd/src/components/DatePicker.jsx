import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X
} from "lucide-react";
import "../styles/datepicker.css";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad = (value) => String(value).padStart(2, "0");

export const toDateString = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const getTodayString = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const parseDateString = (value) => {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
};

export const normalizeDateValue = (value) => {
  const date = parseDateString(value);
  return date ? toDateString(date) : "";
};

export const formatDisplayDate = (value) => {
  const date = parseDateString(value);
  if (!date) return "";
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);

const addDays = (date, days) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const isDateWithinBounds = (value, min, max) => {
  if (!value) return false;
  if (min && value < min) return false;
  if (max && value > max) return false;
  return true;
};

const buildMonthCells = (viewDate) => {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, index) =>
    new Date(year, month, 1 - mondayOffset + index)
  );
};

const usePopoverPosition = (open, triggerRef, popoverRef) => {
  const [position, setPosition] = useState({
    top: 0,
    left: 0,
    width: 344,
    visibility: "hidden"
  });

  const updatePosition = useCallback(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!trigger || !popover) return;

    const rect = trigger.getBoundingClientRect();
    const margin = 8;
    const gap = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(344, Math.max(240, viewportWidth - margin * 2));
    const height = popover.offsetHeight;

    let left = rect.left;
    if (left + width > viewportWidth - margin) {
      left = viewportWidth - margin - width;
    }
    if (left < margin) left = margin;

    let top = rect.bottom + gap;
    if (top + height > viewportHeight - margin) {
      const above = rect.top - gap - height;
      if (above >= margin) {
        top = above;
      } else {
        top = Math.max(margin, viewportHeight - margin - height);
      }
    }

    const next = {
      top: Math.round(top),
      left: Math.round(left),
      width: Math.round(width),
      visibility: "visible"
    };

    setPosition((previous) =>
      previous.top === next.top &&
      previous.left === next.left &&
      previous.width === next.width &&
      previous.visibility === next.visibility
        ? previous
        : next
    );
  }, [open, triggerRef, popoverRef]);

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return undefined;
    const handleViewportChange = () => updatePosition();
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);
    return () => {
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePosition]);

  useLayoutEffect(() => {
    if (open) updatePosition();
  });

  return { position, updatePosition };
};

const useDismiss = (open, setOpen, controlRef, popoverRef, triggerRef) => {
  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (popoverRef.current?.contains(event.target)) return;
      if (controlRef.current?.contains(event.target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      requestAnimationFrame(() => triggerRef.current?.focus());
    };

    document.addEventListener("pointerdown", handlePointerDown, true);
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [open, setOpen, controlRef, popoverRef, triggerRef]);
};

function CalendarHeader({
  viewDate,
  onPrevMonth,
  onNextMonth,
  canGoPrev,
  canGoNext,
  minMonthKey,
  maxMonthKey,
  onMonthChange,
  onYearChange
}) {
  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();
  const { startYear, endYear } = useMemo(() => {
    const minYear =
      minMonthKey === null ? null : Math.floor(minMonthKey / 12);
    const maxYear =
      maxMonthKey === null ? null : Math.floor(maxMonthKey / 12);
    const currentYear = new Date().getFullYear();
    return {
      startYear: minYear ?? Math.min(1900, currentYear),
      endYear: maxYear ?? Math.max(currentYear + 10, minYear ?? currentYear)
    };
  }, [minMonthKey, maxMonthKey]);

  const years = useMemo(() => {
    const first = Math.min(startYear, viewYear);
    const last = Math.max(endYear, viewYear);
    const list = [];
    for (let year = first; year <= last; year += 1) list.push(year);
    return list;
  }, [startYear, endYear, viewYear]);

  const isMonthDisabled = (monthIndex) => {
    const key = viewYear * 12 + monthIndex;
    if (minMonthKey !== null && key < minMonthKey) return true;
    if (maxMonthKey !== null && key > maxMonthKey) return true;
    return false;
  };

  return (
    <div className="mm-dp-header">
      <button
        type="button"
        className="mm-dp-nav"
        onClick={onPrevMonth}
        disabled={!canGoPrev}
        aria-label="Previous month"
      >
        <ChevronLeft size={17} aria-hidden="true" />
      </button>

      <div className="mm-dp-selectors">
        <select
          className="mm-dp-select"
          aria-label="Select month"
          value={viewMonth}
          onChange={(event) => onMonthChange(Number(event.target.value))}
        >
          {MONTHS.map((month, index) => (
            <option key={month} value={index} disabled={isMonthDisabled(index)}>
              {month}
            </option>
          ))}
        </select>

        <select
          className="mm-dp-select mm-dp-year"
          aria-label="Select year"
          value={viewYear}
          onChange={(event) => onYearChange(Number(event.target.value))}
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        className="mm-dp-nav"
        onClick={onNextMonth}
        disabled={!canGoNext}
        aria-label="Next month"
      >
        <ChevronRight size={17} aria-hidden="true" />
      </button>
    </div>
  );
}

function CalendarDay({
  date,
  viewDate,
  selectedValue,
  todayString,
  rangeStart,
  rangeEnd,
  activeRangeField,
  isDayDisabled,
  onSelect,
  onKeyDown
}) {
  const value = toDateString(date);
  const isOutside = date.getMonth() !== viewDate.getMonth();
  const isToday = value === todayString;
  const isSelected = Boolean(selectedValue) && value === selectedValue;
  const isRangeStart = Boolean(rangeStart) && value === rangeStart;
  const isRangeEnd = Boolean(rangeEnd) && value === rangeEnd;
  const isInRange =
    Boolean(rangeStart) &&
    Boolean(rangeEnd) &&
    value > rangeStart &&
    value < rangeEnd;
  const disabled = isDayDisabled(value, date);

  const classNames = [
    "mm-dp-day",
    isOutside ? "is-outside" : "",
    isToday ? "is-today" : "",
    isSelected ? "is-selected" : "",
    isRangeStart ? "is-range-start" : "",
    isRangeEnd ? "is-range-end" : "",
    isInRange ? "is-in-range" : ""
  ]
    .filter(Boolean)
    .join(" ");

  const labelParts = [
    `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
  ];
  if (isToday) labelParts.push("today");
  if (isRangeStart) labelParts.push("start date");
  if (isRangeEnd && rangeEnd !== rangeStart) labelParts.push("end date");

  return (
    <button
      type="button"
      className={classNames}
      disabled={disabled}
      onClick={() => onSelect(value)}
      onKeyDown={(event) => onKeyDown(event, date)}
      aria-label={labelParts.join(", ")}
      aria-pressed={
        rangeStart || rangeEnd || activeRangeField ? isSelected || isRangeStart || isRangeEnd : isSelected
      }
      aria-current={isToday ? "date" : undefined}
      data-date={value}
      data-autofocus={
        isSelected || isRangeStart || (!selectedValue && !rangeStart && isToday)
          ? "true"
          : undefined
      }
    >
      {date.getDate()}
    </button>
  );
}

function CalendarGrid({
  viewDate,
  selectedValue,
  todayString,
  rangeStart,
  rangeEnd,
  activeRangeField,
  isDayDisabled,
  onSelect,
  onKeyDown
}) {
  const cells = useMemo(() => buildMonthCells(viewDate), [viewDate]);
  const monthLabel = `${MONTHS[viewDate.getMonth()]} ${viewDate.getFullYear()}`;

  return (
    <>
      <div className="mm-dp-weekdays" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span className="mm-dp-weekday" key={day}>
            {day}
          </span>
        ))}
      </div>
      <div className="mm-dp-grid" role="grid" aria-label={monthLabel}>
        {cells.map((date) => (
          <CalendarDay
            key={toDateString(date)}
            date={date}
            viewDate={viewDate}
            selectedValue={selectedValue}
            todayString={todayString}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            activeRangeField={activeRangeField}
            isDayDisabled={isDayDisabled}
            onSelect={onSelect}
            onKeyDown={onKeyDown}
          />
        ))}
      </div>
    </>
  );
}

export default function DatePicker({
  id,
  value = "",
  onChange,
  min,
  max,
  disabled = false,
  placeholder = "DD/MM/YYYY",
  className = "",
  triggerClassName = "",
  ariaInvalid = false,
  ariaDescribedBy,
  ariaLabel,
<<<<<<< HEAD
  allowClear = true,
  disableWeekends = false
=======
  allowClear = true
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
}) {
  const generatedId = useId();
  const fieldId = id || `mm-date-${generatedId}`;
  const popoverId = `${fieldId}-calendar`;

  const normalizedValue = normalizeDateValue(value);
  const normalizedMin = normalizeDateValue(min);
  const normalizedMax = normalizeDateValue(max);
  const todayString = getTodayString();
  const todayDate = parseDateString(todayString);

  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    const selected = parseDateString(normalizedValue);
    if (selected) return startOfMonth(selected);
    if (isDateWithinBounds(todayString, normalizedMin, normalizedMax)) {
      return startOfMonth(todayDate);
    }
    const minDate = parseDateString(normalizedMin);
    if (minDate) return startOfMonth(minDate);
    const maxDate = parseDateString(normalizedMax);
    if (maxDate) return startOfMonth(maxDate);
    return startOfMonth(todayDate);
  });

  const controlRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const pendingFocusRef = useRef(null);

  const { position } = usePopoverPosition(open, triggerRef, popoverRef);
  useDismiss(open, setOpen, controlRef, popoverRef, triggerRef);

  const minDate = parseDateString(normalizedMin);
  const maxDate = parseDateString(normalizedMax);
  const minMonthKey = minDate
    ? minDate.getFullYear() * 12 + minDate.getMonth()
    : null;
  const maxMonthKey = maxDate
    ? maxDate.getFullYear() * 12 + maxDate.getMonth()
    : null;
  const viewMonthKey = viewDate.getFullYear() * 12 + viewDate.getMonth();
  const canGoPrev = minMonthKey === null || viewMonthKey > minMonthKey;
  const canGoNext = maxMonthKey === null || viewMonthKey < maxMonthKey;

  useEffect(() => {
    if (!open) return undefined;
    const frame = requestAnimationFrame(() => {
      const popover = popoverRef.current;
      if (!popover) return;
      const target =
        popover.querySelector('[data-autofocus="true"]') || popover;
      target.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open || !pendingFocusRef.current) return;
    const target = popoverRef.current?.querySelector(
      `[data-date="${pendingFocusRef.current}"]`
    );
    if (target) {
      target.focus({ preventScroll: true });
      pendingFocusRef.current = null;
    }
  }, [open, viewDate]);

  const openCalendar = () => {
    if (disabled) return;
    const selected = parseDateString(normalizedValue);
    let base = selected;
    if (!base) {
      if (isDateWithinBounds(todayString, normalizedMin, normalizedMax)) {
        base = todayDate;
      } else if (minDate) {
        base = minDate;
      } else if (maxDate) {
        base = maxDate;
      } else {
        base = todayDate;
      }
    }
    setViewDate(startOfMonth(base));
    setOpen(true);
  };

  const closeCalendar = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  const handleTriggerClick = () => {
    if (open) {
      closeCalendar(false);
    } else {
      openCalendar();
    }
  };

  const handleSelectDate = (dateValue) => {
    onChange?.(dateValue);
    closeCalendar(true);
  };

  const handleClear = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    onChange?.("");
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const handleToday = () => {
    if (!isDateWithinBounds(todayString, normalizedMin, normalizedMax)) return;
    handleSelectDate(todayString);
  };

  const handleMonthChange = (monthIndex) => {
    setViewDate(new Date(viewDate.getFullYear(), monthIndex, 1));
  };

  const handleYearChange = (year) => {
    let month = viewDate.getMonth();
    const key = year * 12 + month;
    if (minMonthKey !== null && key < minMonthKey) {
      month = minDate.getMonth();
    } else if (maxMonthKey !== null && key > maxMonthKey) {
      month = maxDate.getMonth();
    }
    setViewDate(new Date(year, month, 1));
  };

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    setViewDate(
      new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    setViewDate(
      new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1)
    );
  };

<<<<<<< HEAD
  const isDayDisabled = (dateValue, date = parseDateString(dateValue)) => {
    const isWeekend = date && (date.getDay() === 0 || date.getDay() === 6);
    return (
      !isDateWithinBounds(dateValue, normalizedMin, normalizedMax) ||
      (disableWeekends && isWeekend)
    );
  };
=======
  const isDayDisabled = (dateValue) =>
    !isDateWithinBounds(dateValue, normalizedMin, normalizedMax);
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7

  const handleDayKeyDown = (event, date) => {
    let delta = 0;
    if (event.key === "ArrowLeft") delta = -1;
    else if (event.key === "ArrowRight") delta = 1;
    else if (event.key === "ArrowUp") delta = -7;
    else if (event.key === "ArrowDown") delta = 7;
    else if (event.key === "Home") {
      event.preventDefault();
      const homeDate = addDays(date, -((date.getDay() + 6) % 7));
      const homeValue = toDateString(homeDate);
      if (isDayDisabled(homeValue)) return;
      if (homeDate.getMonth() !== viewDate.getMonth()) {
        pendingFocusRef.current = homeValue;
        setViewDate(startOfMonth(homeDate));
      } else {
        popoverRef.current
          ?.querySelector(`[data-date="${homeValue}"]`)
          ?.focus({ preventScroll: true });
      }
      return;
    } else if (event.key === "End") {
      event.preventDefault();
      const weekStart = addDays(date, -((date.getDay() + 6) % 7));
      const endDate = addDays(weekStart, 6);
      const endValue = toDateString(endDate);
      if (isDayDisabled(endValue)) return;
      if (
        endDate.getMonth() !== viewDate.getMonth() ||
        endDate.getFullYear() !== viewDate.getFullYear()
      ) {
        pendingFocusRef.current = endValue;
        setViewDate(startOfMonth(endDate));
      } else {
        popoverRef.current
          ?.querySelector(`[data-date="${endValue}"]`)
          ?.focus({ preventScroll: true });
      }
      return;
    } else {
      return;
    }

    event.preventDefault();
    const nextDate = addDays(date, delta);
    const nextValue = toDateString(nextDate);
    if (isDayDisabled(nextValue)) return;

    if (
      nextDate.getMonth() !== viewDate.getMonth() ||
      nextDate.getFullYear() !== viewDate.getFullYear()
    ) {
      pendingFocusRef.current = nextValue;
      setViewDate(startOfMonth(nextDate));
    } else {
      popoverRef.current
        ?.querySelector(`[data-date="${nextValue}"]`)
        ?.focus({ preventScroll: true });
    }
  };

  const canClear = allowClear && Boolean(normalizedValue) && !disabled;
  const canUseToday = isDateWithinBounds(
    todayString,
    normalizedMin,
    normalizedMax
  );

  return (
    <div className={`mm-dp-control ${className}`.trim()} ref={controlRef}>
      <button
        type="button"
        ref={triggerRef}
        id={fieldId}
        className={`mm-dp-trigger ${open ? "is-open" : ""} ${
          canClear ? "has-clear" : ""
        } ${triggerClassName}`.trim()}
        onClick={handleTriggerClick}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        aria-invalid={ariaInvalid || undefined}
        aria-describedby={ariaDescribedBy || undefined}
        aria-label={ariaLabel || undefined}
      >
        <Calendar size={16} className="mm-dp-icon" aria-hidden="true" />
        <span
          className={`mm-dp-value ${normalizedValue ? "" : "is-placeholder"}`}
        >
          {normalizedValue ? formatDisplayDate(normalizedValue) : placeholder}
        </span>
        <ChevronDown
          size={15}
          className="mm-dp-chevron"
          aria-hidden="true"
        />
      </button>

      {canClear && (
        <button
          type="button"
          className="mm-dp-inline-clear"
          onClick={handleClear}
          aria-label="Clear date"
          title="Clear date"
        >
          <X size={13} aria-hidden="true" />
        </button>
      )}

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            className="mm-dp-popover"
            role="dialog"
            aria-modal="false"
            aria-label={ariaLabel || "Choose date"}
            tabIndex={-1}
            style={position}
          >
            <CalendarHeader
              viewDate={viewDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              canGoPrev={canGoPrev}
              canGoNext={canGoNext}
              minMonthKey={minMonthKey}
              maxMonthKey={maxMonthKey}
              onMonthChange={handleMonthChange}
              onYearChange={handleYearChange}
            />

            <CalendarGrid
              viewDate={viewDate}
              selectedValue={normalizedValue}
              todayString={todayString}
              rangeStart=""
              rangeEnd=""
              activeRangeField=""
              isDayDisabled={isDayDisabled}
              onSelect={handleSelectDate}
              onKeyDown={handleDayKeyDown}
            />

            <div className="mm-dp-footer">
              <div className="mm-dp-footer-left">
                <button
                  type="button"
                  className="mm-dp-link"
                  onClick={handleToday}
                  disabled={!canUseToday}
                >
                  Today
                </button>
                {allowClear && (
                  <button
                    type="button"
                    className="mm-dp-link mm-dp-clear"
                    onClick={handleClear}
                    disabled={!normalizedValue}
                  >
                    Clear
                  </button>
                )}
              </div>
              <span className="mm-dp-selection">
                {normalizedValue
                  ? formatDisplayDate(normalizedValue)
                  : "No date selected"}
              </span>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

export function DateRangePicker({
  id,
  value,
  onApply,
  onClear,
  min,
  max,
  disabled = false,
  placeholder = "Select date range",
  className = "",
  triggerClassName = "",
  ariaInvalid = false,
  ariaDescribedBy,
  ariaLabel,
  requireBoth = true,
  allowClear = true,
  allowToday = true
}) {
  const generatedId = useId();
  const fieldId = id || `mm-date-range-${generatedId}`;
  const popoverId = `${fieldId}-calendar`;

  const normalizedMin = normalizeDateValue(min);
  const normalizedMax = normalizeDateValue(max);
  const normalizedFrom = normalizeDateValue(value?.from);
  const normalizedTo = normalizeDateValue(value?.to);
  const todayString = getTodayString();
  const todayDate = parseDateString(todayString);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({ from: "", to: "" });
  const [activeField, setActiveField] = useState("from");
  const [error, setError] = useState("");
  const [viewDate, setViewDate] = useState(() => startOfMonth(todayDate));

  const controlRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const pendingFocusRef = useRef(null);

  const { position } = usePopoverPosition(open, triggerRef, popoverRef);
  useDismiss(open, setOpen, controlRef, popoverRef, triggerRef);

  const minDate = parseDateString(normalizedMin);
  const maxDate = parseDateString(normalizedMax);
  const minMonthKey = minDate
    ? minDate.getFullYear() * 12 + minDate.getMonth()
    : null;
  const maxMonthKey = maxDate
    ? maxDate.getFullYear() * 12 + maxDate.getMonth()
    : null;
  const viewMonthKey = viewDate.getFullYear() * 12 + viewDate.getMonth();
  const canGoPrev = minMonthKey === null || viewMonthKey > minMonthKey;
  const canGoNext = maxMonthKey === null || viewMonthKey < maxMonthKey;

  useEffect(() => {
    if (!open) return undefined;
    const frame = requestAnimationFrame(() => {
      const popover = popoverRef.current;
      if (!popover) return;
      const target =
        popover.querySelector('[data-autofocus="true"]') || popover;
      target.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open || !pendingFocusRef.current) return;
    const target = popoverRef.current?.querySelector(
      `[data-date="${pendingFocusRef.current}"]`
    );
    if (target) {
      target.focus({ preventScroll: true });
      pendingFocusRef.current = null;
    }
  }, [open, viewDate]);

  const openCalendar = () => {
    if (disabled) return;
    const nextDraft = { from: normalizedFrom, to: normalizedTo };
    setDraft(nextDraft);
    setActiveField(nextDraft.from && !nextDraft.to ? "to" : "from");
    setError("");
    let base = parseDateString(nextDraft.from) || parseDateString(nextDraft.to);
    if (!base) {
      if (isDateWithinBounds(todayString, normalizedMin, normalizedMax)) {
        base = todayDate;
      } else if (minDate) {
        base = minDate;
      } else if (maxDate) {
        base = maxDate;
      } else {
        base = todayDate;
      }
    }
    setViewDate(startOfMonth(base));
    setOpen(true);
  };

  const closeCalendar = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  const handleTriggerClick = () => {
    if (open) {
      closeCalendar(false);
    } else {
      openCalendar();
    }
  };

  const isDayDisabled = (dateValue) => {
    if (!isDateWithinBounds(dateValue, normalizedMin, normalizedMax)) {
      return true;
    }
    if (activeField === "to" && draft.from && dateValue < draft.from) {
      return true;
    }
    return false;
  };

  const handleSelectDate = (dateValue) => {
    setError("");
    if (activeField === "from") {
      const nextTo = draft.to && dateValue <= draft.to ? draft.to : "";
      setDraft({ from: dateValue, to: nextTo });
      setActiveField("to");
    } else {
      if (draft.from && dateValue < draft.from) return;
      setDraft((previous) => ({ ...previous, to: dateValue }));
      setActiveField("from");
    }
  };

  const handleMonthChange = (monthIndex) => {
    setViewDate(new Date(viewDate.getFullYear(), monthIndex, 1));
  };

  const handleYearChange = (year) => {
    let month = viewDate.getMonth();
    const key = year * 12 + month;
    if (minMonthKey !== null && key < minMonthKey) {
      month = minDate.getMonth();
    } else if (maxMonthKey !== null && key > maxMonthKey) {
      month = maxDate.getMonth();
    }
    setViewDate(new Date(year, month, 1));
  };

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    setViewDate(
      new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    setViewDate(
      new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1)
    );
  };

  const handleDayKeyDown = (event, date) => {
    let delta = 0;
    if (event.key === "ArrowLeft") delta = -1;
    else if (event.key === "ArrowRight") delta = 1;
    else if (event.key === "ArrowUp") delta = -7;
    else if (event.key === "ArrowDown") delta = 7;
    else return;

    event.preventDefault();
    const nextDate = addDays(date, delta);
    const nextValue = toDateString(nextDate);
    if (isDayDisabled(nextValue)) return;

    if (
      nextDate.getMonth() !== viewDate.getMonth() ||
      nextDate.getFullYear() !== viewDate.getFullYear()
    ) {
      pendingFocusRef.current = nextValue;
      setViewDate(startOfMonth(nextDate));
    } else {
      popoverRef.current
        ?.querySelector(`[data-date="${nextValue}"]`)
        ?.focus({ preventScroll: true });
    }
  };

  const handleSelectToday = () => {
<<<<<<< HEAD
    if (isDayDisabled(todayString)) return;
=======
    if (!isDateWithinBounds(todayString, normalizedMin, normalizedMax)) return;
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    setDraft({ from: todayString, to: todayString });
    setActiveField("from");
    setError("");
  };

  const applyRange = (nextRange) => {
    if (requireBoth && (!nextRange.from || !nextRange.to)) {
      setError("Select both a start date and an end date.");
      return false;
    }
    if (nextRange.from && nextRange.to && nextRange.from > nextRange.to) {
      setError("Start date must be on or before end date.");
      return false;
    }
    setError("");
    onApply?.(nextRange);
    closeCalendar(true);
    return true;
  };

  const handleApplyClick = () => {
    applyRange({ from: draft.from, to: draft.to });
  };

  const handleClear = (event) => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    setDraft({ from: "", to: "" });
    setActiveField("from");
    setError("");
    if (onClear) {
      onClear();
    } else {
      onApply?.({ from: "", to: "" });
    }
    closeCalendar(true);
  };

  const hasValue = Boolean(normalizedFrom || normalizedTo);
  const canClear = allowClear && hasValue && !disabled;
  const displayValue = (() => {
    if (normalizedFrom && normalizedTo) {
      return `${formatDisplayDate(normalizedFrom)} → ${formatDisplayDate(
        normalizedTo
      )}`;
    }
    if (normalizedFrom) {
      return `${formatDisplayDate(normalizedFrom)} → Select end date`;
    }
    if (normalizedTo) {
      return `Select start date → ${formatDisplayDate(normalizedTo)}`;
    }
    return placeholder;
  })();

<<<<<<< HEAD
  const canUseToday = !isDayDisabled(todayString);
=======
  const canUseToday = isDateWithinBounds(
    todayString,
    normalizedMin,
    normalizedMax
  );
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  const draftHasValue = Boolean(draft.from || draft.to);
  const draftCompactLabel = `${MONTHS_SHORT[viewDate.getMonth()]} ${viewDate.getFullYear()}`;

  return (
    <div
      className={`mm-dp-control mm-drp-control ${className}`.trim()}
      ref={controlRef}
    >
      <button
        type="button"
        ref={triggerRef}
        id={fieldId}
        className={`mm-dp-trigger mm-drp-trigger ${open ? "is-open" : ""} ${
          canClear ? "has-clear" : ""
        } ${triggerClassName}`.trim()}
        onClick={handleTriggerClick}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        aria-invalid={ariaInvalid || undefined}
        aria-describedby={ariaDescribedBy || undefined}
        aria-label={ariaLabel || "Select date range"}
      >
        <Calendar size={16} className="mm-dp-icon" aria-hidden="true" />
        <span className={`mm-dp-value ${hasValue ? "" : "is-placeholder"}`}>
          {displayValue}
        </span>
        <ChevronDown
          size={15}
          className="mm-dp-chevron"
          aria-hidden="true"
        />
      </button>

      {canClear && (
        <button
          type="button"
          className="mm-dp-inline-clear"
          onClick={handleClear}
          aria-label="Clear date range"
          title="Clear date range"
        >
          <X size={13} aria-hidden="true" />
        </button>
      )}

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            className="mm-dp-popover mm-drp-popover"
            role="dialog"
            aria-modal="false"
            aria-label={ariaLabel || "Choose date range"}
            tabIndex={-1}
            style={position}
          >
            <div className="mm-dp-range-heading">
              <span>{draftCompactLabel}</span>
              <span className="mm-dp-range-mode">
                {activeField === "from" ? "Select start date" : "Select end date"}
              </span>
            </div>

            <div className="mm-dp-range-summary">
              <button
                type="button"
                className={`mm-dp-range-chip ${
                  activeField === "from" ? "is-active" : ""
                } ${draft.from ? "" : "is-empty"}`}
                onClick={() => {
                  setActiveField("from");
                  setError("");
                }}
                aria-pressed={activeField === "from"}
              >
                <span>From</span>
                <strong>
                  {draft.from ? formatDisplayDate(draft.from) : "Start date"}
                </strong>
              </button>
              <ArrowRight
                size={14}
                className="mm-dp-range-sep"
                aria-hidden="true"
              />
              <button
                type="button"
                className={`mm-dp-range-chip ${
                  activeField === "to" ? "is-active" : ""
                } ${draft.to ? "" : "is-empty"}`}
                onClick={() => {
                  setActiveField("to");
                  setError("");
                }}
                aria-pressed={activeField === "to"}
              >
                <span>To</span>
                <strong>{draft.to ? formatDisplayDate(draft.to) : "End date"}</strong>
              </button>
            </div>

            <CalendarHeader
              viewDate={viewDate}
              onPrevMonth={handlePrevMonth}
              onNextMonth={handleNextMonth}
              canGoPrev={canGoPrev}
              canGoNext={canGoNext}
              minMonthKey={minMonthKey}
              maxMonthKey={maxMonthKey}
              onMonthChange={handleMonthChange}
              onYearChange={handleYearChange}
            />

            <CalendarGrid
              viewDate={viewDate}
              selectedValue=""
              todayString={todayString}
              rangeStart={draft.from}
              rangeEnd={draft.to}
              activeRangeField={activeField}
              isDayDisabled={isDayDisabled}
              onSelect={handleSelectDate}
              onKeyDown={handleDayKeyDown}
            />

            {error && (
              <p className="mm-dp-error" role="alert">
                {error}
              </p>
            )}

            <div className="mm-dp-footer mm-dp-footer-range">
              <div className="mm-dp-footer-left">
                {allowToday && (
                  <button
                    type="button"
                    className="mm-dp-link"
                    onClick={handleSelectToday}
                    disabled={!canUseToday}
                  >
                    Today
                  </button>
                )}
                {allowClear && (
                  <button
                    type="button"
                    className="mm-dp-link mm-dp-clear"
                    onClick={handleClear}
                    disabled={!draftHasValue && !hasValue}
                  >
                    Clear
                  </button>
                )}
              </div>
              <button
                type="button"
                className="mm-dp-apply"
                onClick={handleApplyClick}
              >
                Apply
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
