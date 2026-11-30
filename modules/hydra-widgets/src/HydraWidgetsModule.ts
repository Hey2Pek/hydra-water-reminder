import { requireOptionalNativeModule } from 'expo';

interface HydraWidgetsModule {
  supportsNativeActions: boolean;
  getPendingEntries(): Promise<string>;
  publish(snapshot: string, acknowledged: string[]): Promise<void>;
  addListener(event: 'onWaterJournalChanged', listener: () => void): { remove(): void };
}
export default requireOptionalNativeModule<HydraWidgetsModule>('HydraWidgets');
