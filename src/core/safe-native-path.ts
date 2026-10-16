/** Bound untrusted native intents before Router's legacy query decoder sees them. */
export function safeNativePath(path: string): string {
  if (typeof path !== 'string' || !path || path.length > 2048) return '/';
  try {
    // Validate, but return the original encoding so Router decodes exactly once.
    const decoded = decodeURI(path);
    if (Array.from(decoded).some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return '/';
    return path;
  } catch { return '/'; }
}
