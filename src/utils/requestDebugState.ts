let isEnabled = false;

export function setRequestDebugLoggingEnabled(enabled: boolean): void {
  isEnabled = enabled;
}

export function isRequestDebugLoggingEnabled(): boolean {
  return isEnabled;
}
