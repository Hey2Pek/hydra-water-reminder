import { safeNativePath } from '../core/safe-native-path';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  const safe = safeNativePath(path);
  try {
    const url = new URL(safe, 'hydraapp:///');
    if (url.pathname === '/add-water' || url.hostname === 'add-water' || url.searchParams.get('openWaterEntry') === '1') {
      return '/(tabs)?openWaterEntry=1';
    }
  } catch { return '/'; }
  return safe;
}
