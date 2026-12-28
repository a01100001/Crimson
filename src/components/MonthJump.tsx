'use client';
// The month's title, which also opens the phone's own month picker: ten years
// back is one tap and a spin of the wheel, not 120 taps on the arrow.
import { monthTitle } from '@/i18n';
import { useApp } from './AppContext';

export function MonthJump({ y, m, onPick, min, max }: { y: number; m: number; onPick: (y: number, m: number) => void; min?: string; max?: string }) {
  const { s } = useApp();
  const value = `${y}-${String(m + 1).padStart(2, '0')}`;
  return (
    <label className="month-jump">
      <h2 aria-live="polite">{monthTitle(s, y, m)}</h2>
      <input
        type="month"
        aria-label={s.pillLog.jump}
        value={value}
        min={min}
        max={max}
        onClick={(e) => {
          try {
            (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
          } catch {
            /* the phone opens its own */
          }
        }}
        onChange={(e) => {
          const [yy, mm] = e.target.value.split('-').map(Number);
          if (yy > 1900 && mm >= 1 && mm <= 12) onPick(yy, mm - 1);
        }}
      />
    </label>
  );
}
