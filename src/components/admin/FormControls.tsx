"use client";

import { Children, isValidElement, useId, useMemo, type ReactElement, type ReactNode } from "react";
import ReactSelect, { type StylesConfig } from "react-select";
import DatePicker from "react-datepicker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "react-datepicker/dist/react-datepicker.css";

type Opt = { value: string; label: string };

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : ""))
    .join("");
}

function extractOptions(children: ReactNode): Opt[] {
  const out: Opt[] = [];
  Children.toArray(children).forEach((child) => {
    if (!isValidElement(child)) return;
    const el = child as ReactElement<{ value?: string | number; children?: ReactNode }>;
    if (el.type === "option") {
      out.push({
        value: String(el.props.value ?? textOf(el.props.children)),
        label: textOf(el.props.children),
      });
    } else if (el.props.children) {
      out.push(...extractOptions(el.props.children));
    }
  });
  return out;
}

const styles: StylesConfig<Opt, false> = {
  control: (base, state) => ({
    ...base,
    minHeight: 38,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    borderColor: state.isFocused ? "#7C3AED" : "#E2E8F0",
    boxShadow: "none",
    fontSize: 13,
    fontWeight: 600,
    color: "#0F172A",
    ":hover": { borderColor: "#7C3AED" },
  }),
  indicatorSeparator: () => ({ display: "none" }),
  singleValue: (base) => ({ ...base, color: "#0F172A" }),
  option: (base, state) => ({
    ...base,
    fontSize: 13,
    backgroundColor: state.isSelected ? "#7C3AED" : state.isFocused ? "#EDE9FE" : "white",
    color: state.isSelected ? "white" : "#0F172A",
    cursor: "pointer",
  }),
  menu: (base) => ({ ...base, borderRadius: 12, overflow: "hidden", zIndex: 60 }),
  menuPortal: (base) => ({ ...base, zIndex: 9999 }),
};

interface SelectProps {
  value: string | number;
  required?: boolean;
  id?: string;
  name?: string;
  onChange: (e: { target: { value: string } }) => void;
  children?: ReactNode;
  className?: string;
  "aria-label"?: string;
  placeholder?: string;
  disabled?: boolean;
}

/** react-select wrapper that keeps the native <select> API (value / onChange(e) / <option> children). */
export function Select({ value, onChange, children, className, disabled, placeholder, ...rest }: SelectProps) {
  const options = useMemo(() => extractOptions(children), [children]);
  const instanceId = useId();
  const selected = options.find((o) => o.value === String(value)) ?? null;
  return (
    <div className={className?.includes("w-full") ? "w-full" : "min-w-[160px]"}>
      <ReactSelect<Opt, false>
        instanceId={instanceId}
        aria-label={rest["aria-label"]}
        options={options}
        value={selected}
        isDisabled={disabled}
        isSearchable
        placeholder={placeholder ?? "Select..."}
        styles={styles}
        menuPortalTarget={typeof document !== "undefined" ? document.body : null}
        menuPosition="fixed"
        onChange={(o) => onChange({ target: { value: o ? o.value : "" } })}
      />
    </div>
  );
}

interface DateInputProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  minDate?: Date;
}

function toDate(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toStr(d: Date | null): string {
  if (!d) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** react-datepicker wrapper using YYYY-MM-DD strings. */
export function DateInput({ value, onChange, placeholder = "Select date", className, minDate }: DateInputProps) {
  return (
    <DatePicker
      selected={toDate(value)}
      onChange={(d: Date | null) => onChange(toStr(d))}
      dateFormat="yyyy-MM-dd"
      placeholderText={placeholder}
      minDate={minDate}
      popperProps={{ strategy: "fixed" }}
      showMonthDropdown
      showYearDropdown
      dropdownMode="select"
      wrapperClassName="w-full"
      className={
        className ??
        "w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#7C3AED]"
      }
    />
  );
}

const fieldCls =
  "w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] focus:outline-none focus:border-[#7C3AED]";

interface FieldProps {
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  className?: string;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  min?: string;
  max?: string;
}

/** Drop-in replacement for <input type="date"> backed by react-datepicker (value/onChange(e) API). */
export function DateField({ value = "", onChange, className, id, required, disabled, placeholder = "Select date", min, max }: FieldProps) {
  return (
    <DatePicker
      id={id}
      selected={toDate(value)}
      onChange={(d: Date | null) => onChange?.({ target: { value: toStr(d) } })}
      dateFormat="yyyy-MM-dd"
      placeholderText={placeholder}
      minDate={min ? toDate(min) ?? undefined : undefined}
      maxDate={max ? toDate(max) ?? undefined : undefined}
      required={required}
      disabled={disabled}
      autoComplete="off"
      popperProps={{ strategy: "fixed" }}
      showMonthDropdown
      showYearDropdown
      dropdownMode="select"
      wrapperClassName="w-full"
      className={className ?? fieldCls}
    />
  );
}

function toTime(v: string): Date | null {
  const m = /^(\d{2}):(\d{2})/.exec(v);
  if (!m) return null;
  const d = new Date();
  d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d;
}

/** Drop-in replacement for <input type="time"> backed by react-datepicker (HH:mm strings). */
export function TimeField({ value = "", onChange, className, id, required, disabled, placeholder = "Select time" }: FieldProps) {
  return (
    <DatePicker
      id={id}
      selected={toTime(value)}
      onChange={(d: Date | null) =>
        onChange?.({
          target: {
            value: d ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : "",
          },
        })
      }
      showTimeSelect
      showTimeSelectOnly
      timeIntervals={15}
      timeCaption="Time"
      dateFormat="HH:mm"
      timeFormat="HH:mm"
      placeholderText={placeholder}
      required={required}
      disabled={disabled}
      autoComplete="off"
      popperProps={{ strategy: "fixed" }}
      wrapperClassName="w-full"
      className={className ?? fieldCls}
    />
  );
}

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  loading?: boolean;
  label?: string;
}

/** Server-side pagination footer (same look as the bookings page). */
export function Pagination({ page, pageSize, total, onPageChange, loading, label = "records" }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  const items = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
    .reduce<(number | "ellipsis")[]>((acc, p, idx, arr) => {
      if (idx > 0 && p - (arr[idx - 1] as number) > 1) acc.push("ellipsis");
      acc.push(p);
      return acc;
    }, []);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC]/60 text-xs">
      <div className="text-[#64748B] font-medium">
        Showing <span className="font-bold text-[#0F172A]">{start}</span> to{" "}
        <span className="font-bold text-[#0F172A]">{end}</span> of{" "}
        <span className="font-bold text-[#0F172A]">{total}</span> {label}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1 || loading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] font-semibold hover:bg-[#F1F5F9] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-1">
          {items.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`ellipsis-${idx}`} className="px-1.5 text-[#64748B] select-none">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                disabled={loading}
                className={`min-w-7 h-7 px-2 rounded-lg font-bold text-xs transition-colors ${
                  page === item
                    ? "bg-[#8B5CF6] text-white shadow-sm"
                    : "bg-white border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F1F5F9]"
                }`}
              >
                {item}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages || loading}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] font-semibold hover:bg-[#F1F5F9] disabled:opacity-40 disabled:pointer-events-none transition-colors"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}