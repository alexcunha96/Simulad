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

export interface SimCalendarDate {
  dayOfMonth: number;
  monthIndex: number;
  monthName: string;
  year: number;
  season: 'Inverno' | 'Primavera' | 'Verão' | 'Outono';
  seasonDemandMultiplier: number;
  specialPeriod: string | null;
}

const MONTHS = [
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

export function getCalendarDate(simDay: number): SimCalendarDate {
  const zeroIdx = Math.max(0, simDay - 1);
  const year = 2026 + Math.floor(zeroIdx / 360);
  const dayOfYear = zeroIdx % 360;
  const monthIndex = Math.floor(dayOfYear / 30);
  const dayOfMonth = (dayOfYear % 30) + 1;
  const monthName = MONTHS[monthIndex] ?? 'Janeiro';

  let season: SimCalendarDate['season'] = 'Inverno';
  let seasonDemandMultiplier = 1.0;
  if (monthIndex >= 2 && monthIndex <= 4) {
    season = 'Primavera';
    seasonDemandMultiplier = 1.05;
  } else if (monthIndex >= 5 && monthIndex <= 7) {
    season = 'Verão';
    seasonDemandMultiplier = 1.1;
  } else if (monthIndex >= 8 && monthIndex <= 10) {
    season = 'Outono';
    seasonDemandMultiplier = 1.08;
  } else {
    season = 'Inverno';
    seasonDemandMultiplier = 1.02;
  }

  let specialPeriod: string | null = null;
  if (monthIndex === 10 && dayOfMonth >= 22 && dayOfMonth <= 29) {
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

  return {
    dayOfMonth,
    monthIndex,
    monthName,
    year,
    season,
    seasonDemandMultiplier,
    specialPeriod,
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
