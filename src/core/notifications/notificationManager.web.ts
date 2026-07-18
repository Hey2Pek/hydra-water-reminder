export class NotificationManager {
  static async init(): Promise<void> {}

  static async requestPermissions(): Promise<boolean> {
    return false;
  }

  static async checkPermissions(): Promise<boolean> {
    return false;
  }

  static async cancelAll(): Promise<void> {}

  static async scheduleDailyReminders(): Promise<void> {}

  static async scheduleNextReminder(): Promise<void> {}
}
