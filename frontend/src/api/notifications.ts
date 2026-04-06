import { api } from "../lib/auth";

export interface NotificationSettings {
  id: string;
  enabled: boolean;
  smtp_host: string;
  smtp_port: number;
  smtp_use_tls: boolean;
  smtp_username: string;
  smtp_password: string;
  from_email: string;
  notify_to: string;
  notify_on_checkout: boolean;
  notify_on_checkin: boolean;
  notify_warranty_alerts: boolean;
  warranty_alert_days: number;
  created_at: string;
  updated_at: string;
}

export type NotificationSettingsUpdate = Partial<Omit<NotificationSettings, "id" | "created_at" | "updated_at">>;

export const notificationsApi = {
  getSettings: () =>
    api.get<NotificationSettings>("/notifications/settings").then((r) => r.data),

  updateSettings: (data: NotificationSettingsUpdate) =>
    api.put<NotificationSettings>("/notifications/settings", data).then((r) => r.data),

  sendTestEmail: () =>
    api.post<{ detail: string }>("/notifications/test-email").then((r) => r.data),

  sendWarrantyDigest: () =>
    api.post<{ detail: string }>("/notifications/send-warranty-digest").then((r) => r.data),
};
