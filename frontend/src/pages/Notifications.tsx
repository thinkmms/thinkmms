import { useState, useEffect } from "react";
import { Mail, Send, RefreshCw, CheckCircle, AlertCircle } from "lucide-react";
import { notificationsApi, NotificationSettings } from "../api/notifications";

type Status = { type: "success" | "error"; message: string } | null;

export default function Notifications() {
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [digesting, setDigesting] = useState(false);
  const [status, setStatus] = useState<Status>(null);
  const [passwordChanged, setPasswordChanged] = useState(false);

  useEffect(() => {
    notificationsApi.getSettings().then(setSettings).catch(console.error);
  }, []);

  function flash(type: "success" | "error", message: string) {
    setStatus({ type, message });
    setTimeout(() => setStatus(null), 4000);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const payload = { ...settings };
      // Don't send the masked placeholder back
      if (!passwordChanged) delete (payload as Partial<NotificationSettings>).smtp_password;
      const updated = await notificationsApi.updateSettings(payload);
      setSettings(updated);
      setPasswordChanged(false);
      flash("success", "Settings saved successfully.");
    } catch {
      flash("error", "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    try {
      const r = await notificationsApi.sendTestEmail();
      flash("success", r.detail);
    } catch (err: any) {
      flash("error", err?.response?.data?.detail ?? "Failed to send test email.");
    } finally {
      setTesting(false);
    }
  }

  async function handleDigest() {
    setDigesting(true);
    try {
      const r = await notificationsApi.sendWarrantyDigest();
      flash("success", r.detail);
    } catch (err: any) {
      flash("error", err?.response?.data?.detail ?? "Failed to send warranty digest.");
    } finally {
      setDigesting(false);
    }
  }

  function set<K extends keyof NotificationSettings>(key: K, value: NotificationSettings[K]) {
    setSettings((prev) => prev ? { ...prev, [key]: value } : prev);
  }

  if (!settings) {
    return (
      <div className="p-8 text-gray-500 text-sm">Loading notification settings…</div>
    );
  }

  return (
    <div className="p-8 max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Mail size={22} className="text-blue-600" />
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Apple Mail Notifications</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Send email alerts via Apple Mail (iCloud SMTP) or any SMTP server.
          </p>
        </div>
      </div>

      {status && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-md mb-6 text-sm ${
            status.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {status.type === "success" ? (
            <CheckCircle size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          {status.message}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Enable toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div>
            <p className="text-sm font-medium text-gray-900">Enable email notifications</p>
            <p className="text-xs text-gray-500 mt-0.5">Emails will only be sent when this is on.</p>
          </div>
          <button
            type="button"
            onClick={() => set("enabled", !settings.enabled)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              settings.enabled ? "bg-blue-600" : "bg-gray-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                settings.enabled ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* SMTP section */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            SMTP / Apple Mail Settings
          </h2>
          <p className="text-xs text-gray-500 -mt-2">
            Apple Mail (iCloud): host <code className="bg-gray-100 px-1 rounded">smtp.mail.me.com</code>, port{" "}
            <code className="bg-gray-100 px-1 rounded">587</code>. Use an{" "}
            <strong>app-specific password</strong> from{" "}
            <span className="font-mono">appleid.apple.com</span>.
          </p>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">SMTP Host</label>
              <input
                type="text"
                value={settings.smtp_host}
                onChange={(e) => set("smtp_host", e.target.value)}
                className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="smtp.mail.me.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Port</label>
              <input
                type="number"
                value={settings.smtp_port}
                onChange={(e) => set("smtp_port", Number(e.target.value))}
                className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="tls"
              checked={settings.smtp_use_tls}
              onChange={(e) => set("smtp_use_tls", e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600"
            />
            <label htmlFor="tls" className="text-sm text-gray-700">
              Use STARTTLS (recommended)
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Apple ID / Username
              </label>
              <input
                type="text"
                value={settings.smtp_username}
                onChange={(e) => set("smtp_username", e.target.value)}
                className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="you@icloud.com"
                autoComplete="off"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                App-Specific Password
              </label>
              <input
                type="password"
                value={settings.smtp_password}
                onChange={(e) => {
                  set("smtp_password", e.target.value);
                  setPasswordChanged(true);
                }}
                className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="xxxx-xxxx-xxxx-xxxx"
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">From Address</label>
              <input
                type="email"
                value={settings.from_email}
                onChange={(e) => set("from_email", e.target.value)}
                className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="you@icloud.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Send Notifications To
              </label>
              <input
                type="text"
                value={settings.notify_to}
                onChange={(e) => set("notify_to", e.target.value)}
                className="w-full text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="it@company.com, admin@company.com"
              />
              <p className="text-xs text-gray-400 mt-1">Comma-separated for multiple recipients.</p>
            </div>
          </div>
        </div>

        {/* Notification triggers */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Notification Triggers
          </h2>

          {[
            { key: "notify_on_checkout" as const, label: "Asset checked out", desc: "Email when an asset is assigned to someone." },
            { key: "notify_on_checkin" as const, label: "Asset checked in", desc: "Email when an asset is returned." },
            { key: "notify_warranty_alerts" as const, label: "Warranty expiry digest", desc: "Include assets with expiring warranties in digest." },
          ].map(({ key, label, desc }) => (
            <label key={key} className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings[key] as boolean}
                onChange={(e) => set(key, e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600"
              />
              <div>
                <p className="text-sm font-medium text-gray-800">{label}</p>
                <p className="text-xs text-gray-500">{desc}</p>
              </div>
            </label>
          ))}

          <div className="flex items-center gap-3 mt-1">
            <label className="text-sm text-gray-700 whitespace-nowrap">Warranty alert window:</label>
            <input
              type="number"
              value={settings.warranty_alert_days}
              onChange={(e) => set("warranty_alert_days", Number(e.target.value))}
              min={1}
              max={365}
              className="w-24 text-sm border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <span className="text-sm text-gray-500">days</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {saving ? "Saving…" : "Save Settings"}
          </button>

          <button
            type="button"
            onClick={handleTest}
            disabled={testing || !settings.enabled}
            title={!settings.enabled ? "Enable notifications first" : ""}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            <Send size={14} />
            {testing ? "Sending…" : "Send Test Email"}
          </button>

          <button
            type="button"
            onClick={handleDigest}
            disabled={digesting || !settings.enabled}
            title={!settings.enabled ? "Enable notifications first" : ""}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            <RefreshCw size={14} />
            {digesting ? "Sending…" : "Send Warranty Digest"}
          </button>
        </div>
      </form>
    </div>
  );
}
