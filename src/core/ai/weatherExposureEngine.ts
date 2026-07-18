export type ExposureSlotStatus = 'locked' | 'forecast';

export interface HourlyWeatherPoint {
  timestamp: number;
  temperature: number;
  humidity: number;
  apparentTemperature: number;
}

export interface WeatherExposureSlot {
  startAt: number;
  endAt: number;
  temperature: number;
  humidity: number;
  apparentTemperature: number;
  locationName: string;
  adjustmentMl: number;
  status: ExposureSlotStatus;
}

export interface WeatherExposurePlan {
  date: string;
  slots: WeatherExposureSlot[];
  adjustmentMl: number;
  updatedAt: number;
  revisionDeltaMl: number;
  revisionReason: 'daily-plan' | 'location-change';
}

const HOUR_MS = 60 * 60 * 1000;
const MAX_DAILY_WEATHER_ADJUSTMENT_ML = 750;

function parseClock(value: string, fallback: string): { hour: number; minute: number } {
  const [rawHour, rawMinute] = (value || fallback).split(':').map(Number);
  return {
    hour: Number.isFinite(rawHour) ? Math.min(23, Math.max(0, rawHour)) : Number(fallback.slice(0, 2)),
    minute: Number.isFinite(rawMinute) ? Math.min(59, Math.max(0, rawMinute)) : Number(fallback.slice(3, 5)),
  };
}

export function getWakingWindow(
  date: string,
  wakeUpTime: string,
  bedTime: string
): { startAt: number; endAt: number } {
  const wake = parseClock(wakeUpTime, '07:00');
  const bed = parseClock(bedTime, '23:00');
  const start = new Date(`${date}T00:00:00`);
  start.setHours(wake.hour, wake.minute, 0, 0);

  const end = new Date(`${date}T00:00:00`);
  end.setHours(bed.hour, bed.minute, 0, 0);
  if (end.getTime() <= start.getTime()) end.setDate(end.getDate() + 1);

  return { startAt: start.getTime(), endAt: end.getTime() };
}

/**
 * A deliberately conservative wellness estimate, not a clinical prescription.
 * Apparent temperature already combines heat, humidity, wind and radiation.
 * The 0.35 exposure factor avoids assuming the user spends the whole hour outdoors.
 */
export function calculateHourlyWeatherAdjustment(
  apparentTemperature: number,
  humidity: number,
  durationHours = 1
): number {
  if (!Number.isFinite(apparentTemperature) || !Number.isFinite(humidity) || durationHours <= 0) {
    return 0;
  }

  let outdoorRate = 0;
  if (apparentTemperature >= 38) {
    outdoorRate = Math.min(180, 112 + (apparentTemperature - 38) * 15);
  } else if (apparentTemperature >= 32) {
    outdoorRate = 40 + (apparentTemperature - 32) * 12;
  } else if (apparentTemperature >= 27) {
    outdoorRate = (apparentTemperature - 27) * 8;
  }

  // Very dry air can modestly increase respiratory and skin water loss.
  if (humidity < 25) outdoorRate += 10;

  return Math.max(0, Math.round(outdoorRate * 0.35 * durationHours));
}

function buildSlots(
  hourly: HourlyWeatherPoint[],
  rangeStart: number,
  rangeEnd: number,
  locationName: string,
  now: number
): WeatherExposureSlot[] {
  return hourly.flatMap((point) => {
    const pointEnd = point.timestamp + HOUR_MS;
    const startAt = Math.max(point.timestamp, rangeStart);
    const endAt = Math.min(pointEnd, rangeEnd);
    if (endAt <= startAt) return [];

    const durationHours = (endAt - startAt) / HOUR_MS;
    return [{
      startAt,
      endAt,
      temperature: point.temperature,
      humidity: point.humidity,
      apparentTemperature: point.apparentTemperature,
      locationName,
      adjustmentMl: calculateHourlyWeatherAdjustment(
        point.apparentTemperature,
        point.humidity,
        durationHours
      ),
      status: endAt <= now ? 'locked' as const : 'forecast' as const,
    }];
  });
}

function capAdjustment(slots: WeatherExposureSlot[]): number {
  const total = slots.reduce((sum, slot) => sum + slot.adjustmentMl, 0);
  return Math.min(MAX_DAILY_WEATHER_ADJUSTMENT_ML, Math.max(0, Math.round(total)));
}

export function createDailyExposurePlan(args: {
  date: string;
  wakeUpTime: string;
  bedTime: string;
  hourly: HourlyWeatherPoint[];
  locationName: string;
  now?: number;
}): WeatherExposurePlan {
  const now = args.now ?? Date.now();
  const window = getWakingWindow(args.date, args.wakeUpTime, args.bedTime);
  const slots = buildSlots(args.hourly, window.startAt, window.endAt, args.locationName, now);

  return {
    date: args.date,
    slots,
    adjustmentMl: capAdjustment(slots),
    updatedAt: now,
    revisionDeltaMl: capAdjustment(slots),
    revisionReason: 'daily-plan',
  };
}

export function reviseExposurePlanForLocation(args: {
  existing: WeatherExposurePlan;
  hourly: HourlyWeatherPoint[];
  locationName: string;
  changedAt?: number;
  wakeUpTime: string;
  bedTime: string;
}): WeatherExposurePlan {
  const changedAt = args.changedAt ?? Date.now();
  const window = getWakingWindow(args.existing.date, args.wakeUpTime, args.bedTime);
  const lockedSlots: WeatherExposureSlot[] = [];

  for (const slot of args.existing.slots) {
    if (slot.endAt <= changedAt) {
      lockedSlots.push({ ...slot, status: 'locked' });
      continue;
    }

    if (slot.startAt < changedAt && slot.endAt > changedAt) {
      const lockedDuration = (changedAt - slot.startAt) / (slot.endAt - slot.startAt);
      lockedSlots.push({
        ...slot,
        endAt: changedAt,
        adjustmentMl: Math.max(0, Math.round(slot.adjustmentMl * lockedDuration)),
        status: 'locked',
      });
    }
  }

  const futureStart = Math.max(changedAt, window.startAt);
  const futureSlots = buildSlots(
    args.hourly,
    futureStart,
    window.endAt,
    args.locationName,
    changedAt
  );
  const slots = [...lockedSlots, ...futureSlots].sort((a, b) => a.startAt - b.startAt);
  const adjustmentMl = capAdjustment(slots);

  return {
    date: args.existing.date,
    slots,
    adjustmentMl,
    updatedAt: changedAt,
    revisionDeltaMl: adjustmentMl - args.existing.adjustmentMl,
    revisionReason: 'location-change',
  };
}

export function distanceBetweenKm(
  first: { latitude: number; longitude: number },
  second: { latitude: number; longitude: number }
): number {
  const toRadians = (value: number) => value * Math.PI / 180;
  const earthRadiusKm = 6371;
  const deltaLat = toRadians(second.latitude - first.latitude);
  const deltaLon = toRadians(second.longitude - first.longitude);
  const firstLat = toRadians(first.latitude);
  const secondLat = toRadians(second.latitude);
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(firstLat) * Math.cos(secondLat) * Math.sin(deltaLon / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
