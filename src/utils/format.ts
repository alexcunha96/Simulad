export function formatCurrency(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('pt-PT').format(Math.round(safe));
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${(safe * 100).toFixed(decimals)}%`;
}

export function formatClockTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatHour(hour: number): string {
  return `${String(Math.max(0, Math.min(23, Math.floor(hour)))).padStart(2, '0')}:00`;
}

export const CALENDAR_START_YEAR = 2026;
export const CALENDAR_START_UTC = Date.UTC(CALENDAR_START_YEAR, 0, 1);
export const PAYROLL_DAY_OF_MONTH = 28;
const MS_PER_DAY = 86_400_000;

export interface SimCalendarDate {
  simDay: number;
  dayOfMonth: number;
  daysInMonth: number;
  monthIndex: number; // 0..11
  monthName: string;
  shortMonthName: string;
  year: number;
  weekdayIndex: number; // 0=Dom .. 6=Sáb
  weekdayName: string;
  weekdayShort: string;
  isWeekend: boolean;
  isPayrollDay: boolean;
  isLastDayOfMonth: boolean;
  daysUntilPayroll: number;
  nextPayrollSimDay: number;
  daysUntilMonthEnd: number;
  monthEndSimDay: number;
  shortDateLabel: string; // ex: "1 Jan"
  compactDateLabel: string; // ex: "Qui, 1 Jan"
  fullDateLabel: string; // ex: "Quinta-feira, 1 de Janeiro de 2026"
  isoDate: string; // ex: "2026-01-01"
  season: 'Inverno' | 'Primavera' | 'Verão' | 'Outono';
  seasonDemandMultiplier: number;
  specialPeriod: string | null;
}

export const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const MONTHS_SHORT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

const WEEKDAYS_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const CALENDAR_WEEKDAY_HEADERS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function getDaysInGregorianMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function getBlackFridayDay(year: number): number {
  // 4th Friday of November (monthIndex 10)
  const nov1Weekday = new Date(Date.UTC(year, 10, 1)).getUTCDay(); // 0=Sun..6=Sat
  const firstFriday = 1 + ((5 - nov1Weekday + 7) % 7);
  return firstFriday + 21;
}

function getSeasonAndSpecialPeriod(
  year: number,
  monthIndex: number,
  dayOfMonth: number
): {
  season: SimCalendarDate['season'];
  seasonDemandMultiplier: number;
  specialPeriod: string | null;
} {
  let season: SimCalendarDate['season'] = 'Inverno';
  let seasonDemandMultiplier = 1.02;

  if (monthIndex >= 2 && monthIndex <= 4) {
    season = 'Primavera';
    seasonDemandMultiplier = 1.05;
  } else if (monthIndex >= 5 && monthIndex <= 7) {
    season = 'Verão';
    seasonDemandMultiplier = 1.1;
  } else if (monthIndex >= 8 && monthIndex <= 10) {
    season = 'Outono';
    seasonDemandMultiplier = 1.08;
  }

  let specialPeriod: string | null = null;
  const blackFriday = getBlackFridayDay(year);
  if (monthIndex === 10 && dayOfMonth >= blackFriday - 4 && dayOfMonth <= blackFriday + 2) {
    specialPeriod = 'Black Friday';
    seasonDemandMultiplier = 1.55;
  } else if (monthIndex === 11 && dayOfMonth >= 10 && dayOfMonth <= 24) {
    specialPeriod = 'Época de Natal';
    seasonDemandMultiplier = 1.48;
  } else if (monthIndex === 6 && dayOfMonth >= 15 && dayOfMonth <= 25) {
    specialPeriod = 'Saldos de Verão';
    seasonDemandMultiplier = 1.28;
  } else if (monthIndex === 8 && dayOfMonth >= 1 && dayOfMonth <= 12) {
    specialPeriod = 'Regresso às Aulas';
    seasonDemandMultiplier = 1.24;
  }

  return { season, seasonDemandMultiplier, specialPeriod };
}

export function getCalendarDate(simDay: number): SimCalendarDate {
  const safeDay = Number.isFinite(simDay) ? Math.max(1, Math.floor(simDay)) : 1;
  const dateObj = new Date(CALENDAR_START_UTC + (safeDay - 1) * MS_PER_DAY);
  const year = dateObj.getUTCFullYear();
  const monthIndex = dateObj.getUTCMonth();
  const dayOfMonth = dateObj.getUTCDate();
  const weekdayIndex = dateObj.getUTCDay();
  const daysInMonth = getDaysInGregorianMonth(year, monthIndex);

  const monthName = MONTHS[monthIndex] ?? 'Janeiro';
  const shortMonthName = MONTHS_SHORT[monthIndex] ?? 'Jan';
  const weekdayName = WEEKDAYS_FULL[weekdayIndex] ?? 'Segunda-feira';
  const weekdayShort = WEEKDAYS_SHORT[weekdayIndex] ?? 'Seg';
  const isWeekend = weekdayIndex === 0 || weekdayIndex === 6;
  const isPayrollDay = dayOfMonth === PAYROLL_DAY_OF_MONTH;
  const isLastDayOfMonth = dayOfMonth === daysInMonth;

  const daysUntilPayroll =
    dayOfMonth <= PAYROLL_DAY_OF_MONTH
      ? PAYROLL_DAY_OF_MONTH - dayOfMonth
      : daysInMonth - dayOfMonth + PAYROLL_DAY_OF_MONTH;
  const nextPayrollSimDay = safeDay + daysUntilPayroll;

  const daysUntilMonthEnd = daysInMonth - dayOfMonth;
  const monthEndSimDay = safeDay + daysUntilMonthEnd;

  const shortDateLabel = `${dayOfMonth} ${shortMonthName}`;
  const compactDateLabel = `${weekdayShort}, ${dayOfMonth} ${shortMonthName}`;
  const fullDateLabel = `${weekdayName}, ${dayOfMonth} de ${monthName} de ${year}`;
  const isoDate = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(dayOfMonth).padStart(2, '0')}`;

  const { season, seasonDemandMultiplier, specialPeriod } = getSeasonAndSpecialPeriod(
    year,
    monthIndex,
    dayOfMonth
  );

  return {
    simDay: safeDay,
    dayOfMonth,
    daysInMonth,
    monthIndex,
    monthName,
    shortMonthName,
    year,
    weekdayIndex,
    weekdayName,
    weekdayShort,
    isWeekend,
    isPayrollDay,
    isLastDayOfMonth,
    daysUntilPayroll,
    nextPayrollSimDay,
    daysUntilMonthEnd,
    monthEndSimDay,
    shortDateLabel,
    compactDateLabel,
    fullDateLabel,
    isoDate,
    season,
    seasonDemandMultiplier,
    specialPeriod,
  };
}

export interface CalendarGridCell {
  dayOfMonth: number;
  simDay: number;
  isWeekend: boolean;
  isPayrollDay: boolean;
  isLastDayOfMonth: boolean;
  specialPeriod: string | null;
}

export function getMonthCalendarGrid(
  year: number,
  monthIndex: number
): {
  year: number;
  monthIndex: number;
  monthName: string;
  shortMonthName: string;
  daysInMonth: number;
  cells: (CalendarGridCell | null)[];
} {
  const daysInMonth = getDaysInGregorianMonth(year, monthIndex);
  const firstWeekdaySun0 = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const leadingEmpty = (firstWeekdaySun0 + 6) % 7; // Monday = 0 .. Sunday = 6

  const cells: (CalendarGridCell | null)[] = Array.from({ length: leadingEmpty }, () => null);

  for (let d = 1; d <= daysInMonth; d++) {
    const utc = Date.UTC(year, monthIndex, d);
    const simDay = Math.round((utc - CALENDAR_START_UTC) / MS_PER_DAY) + 1;
    const weekday = new Date(utc).getUTCDay();
    const { specialPeriod } = getSeasonAndSpecialPeriod(year, monthIndex, d);
    cells.push({
      dayOfMonth: d,
      simDay,
      isWeekend: weekday === 0 || weekday === 6,
      isPayrollDay: d === PAYROLL_DAY_OF_MONTH,
      isLastDayOfMonth: d === daysInMonth,
      specialPeriod,
    });
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return {
    year,
    monthIndex,
    monthName: MONTHS[monthIndex] ?? 'Janeiro',
    shortMonthName: MONTHS_SHORT[monthIndex] ?? 'Jan',
    daysInMonth,
    cells,
  };
}

// Web Audio API subtle synthesized game feedback
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSound(
  type: 'buy' | 'upgrade' | 'sale' | 'campaign' | 'achievement' | 'click',
  enabled: boolean
): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'click') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'buy') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.09);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'sale') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.06);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === 'campaign') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(380, now);
      osc.frequency.setValueAtTime(510, now + 0.07);
      osc.frequency.setValueAtTime(680, now + 0.14);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'upgrade' || type === 'achievement') {
      osc.type = 'sine';
      const freqs = type === 'achievement' ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
      freqs.forEach((f, idx) => {
        osc.frequency.setValueAtTime(f, now + idx * 0.075);
      });
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + freqs.length * 0.08 + 0.16);
      osc.start(now);
      osc.stop(now + freqs.length * 0.08 + 0.16);
    }
  } catch {
    // Ignore audio context blocks
  }
}
