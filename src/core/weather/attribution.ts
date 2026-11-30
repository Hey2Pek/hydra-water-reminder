export interface AppleWeatherAttribution {
  markURL: string;
  legalPageURL: string;
}

export function isAppleWeatherURL(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port
      && (url.hostname === 'apple.com' || url.hostname.endsWith('.apple.com'));
  } catch { return false; }
}

export function isWeatherAttribution(value: unknown): value is AppleWeatherAttribution {
  if (!value || typeof value !== 'object') return false;
  const attribution = value as Record<string, unknown>;
  return isAppleWeatherURL(attribution.markURL) && isAppleWeatherURL(attribution.legalPageURL);
}
