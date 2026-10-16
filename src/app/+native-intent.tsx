import { safeNativePath } from '../core/safe-native-path';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return safeNativePath(path);
}
