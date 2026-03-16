import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Lock,
  Trash2,
  RotateCcw,
  LogOut,
  MessageSquare,
  KeyRound,
  Smartphone,
  ShieldCheck,
  Package,
  CreditCard,
  CheckCircle2,
  XCircle,
  Minus,
  AlertTriangle,
} from "lucide-react";
import { ws1Api, WS1Device } from "../api/workspaceOne";
import { cn } from "../lib/utils";

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex gap-2 py-2 border-b last:border-b-0">
      <span className="text-sm text-gray-500 w-40 shrink-0">{label}</span>
      <span className="text-sm text-gray-900 break-all">{String(value)}</span>
    </div>
  );
}

function SectionCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white border rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b bg-gray-50">
        <span className="text-gray-400">{icon}</span>
        <h3 className="font-medium text-gray-800 text-sm">{title}</h3>
      </div>
      <div className="px-4 py-1">{children}</div>
    </div>
  );
}

function CompliancePill({ status }: { status?: string }) {
  if (!status || status === "NotAvailable")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-500">
        <Minus size={10} /> Not available
      </span>
    );
  if (status === "Compliant")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-green-100 text-green-700">
        <CheckCircle2 size={10} /> Compliant
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-red-100 text-red-700">
      <XCircle size={10} /> Non-Compliant
    </span>
  );
}

export default function WorkspaceOneDevice() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const deviceId = parseInt(id!, 10);

  const [device, setDevice] = useState<WS1Device | null>(null);
  const [compliance, setCompliance] = useState<unknown>(null);
  const [profiles, setProfiles] = useState<unknown>(null);
  const [apps, setApps] = useState<unknown>(null);

  const [loading, setLoading] = useState(true);
  const [loadingCompliance, setLoadingCompliance] = useState(false);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [loadingApps, setLoadingApps] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    ws1Api
      .getDevice(deviceId)
      .then(setDevice)
      .catch(() => setError("Failed to load device"))
      .finally(() => setLoading(false));
  }, [deviceId]);

  function loadCompliance() {
    setLoadingCompliance(true);
    ws1Api
      .getCompliance(deviceId)
      .then(setCompliance)
      .catch(() => {})
      .finally(() => setLoadingCompliance(false));
  }

  function loadProfiles() {
    setLoadingProfiles(true);
    ws1Api
      .getProfiles(deviceId)
      .then(setProfiles)
      .catch(() => {})
      .finally(() => setLoadingProfiles(false));
  }

  function loadApps() {
    setLoadingApps(true);
    ws1Api
      .getApps(deviceId)
      .then(setApps)
      .catch(() => {})
      .finally(() => setLoadingApps(false));
  }

  async function runAction(action: string, label: string) {
    if (
      ["wipe", "enterprise-wipe", "unenroll"].includes(action) &&
      !confirm(`Are you sure you want to ${label} this device?`)
    )
      return;

    setActionLoading(action);
    setActionSuccess(null);
    try {
      const fns: Record<string, (id: number) => Promise<unknown>> = {
        lock: ws1Api.lock,
        wipe: ws1Api.wipe,
        "enterprise-wipe": ws1Api.enterpriseWipe,
        "enterprise-reset": ws1Api.enterpriseReset,
        "clear-passcode": ws1Api.clearPasscode,
        sync: ws1Api.sync,
        unenroll: ws1Api.unenroll,
      };
      await fns[action](deviceId);
      setActionSuccess(`${label} command sent successfully`);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        `${label} failed`;
      alert(msg);
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        <RefreshCw size={24} className="animate-spin" />
      </div>
    );
  }

  if (error || !device) {
    return (
      <div className="p-6 flex items-center gap-2 text-red-600">
        <AlertTriangle size={20} />
        {error || "Device not found"}
      </div>
    );
  }

  const friendlyName = device.FriendlyName || device.DeviceFriendlyName || `Device ${deviceId}`;

  // Compliance policies array
  const compliancePolicies = (
    (compliance as { CompliancePolicies?: unknown[] } | null)?.CompliancePolicies ||
    (compliance as unknown[]) ||
    []
  ) as Array<{ PolicyName?: string; Status?: string; LastComplianceCheck?: string }>;

  // Profiles array
  const profileList = (
    (profiles as { DeviceProfiles?: unknown[] } | null)?.DeviceProfiles ||
    (profiles as unknown[]) ||
    []
  ) as Array<{ Name?: string; Status?: string; Type?: string }>;

  // Apps array
  const appList = (
    (apps as { DeviceApps?: unknown[] } | null)?.DeviceApps ||
    (apps as unknown[]) ||
    []
  ) as Array<{ ApplicationName?: string; Version?: string; Status?: string }>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button
          onClick={() => navigate("/workspace-one")}
          className="p-2 rounded-lg border hover:bg-gray-50 text-gray-500"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{friendlyName}</h1>
          <p className="text-sm text-gray-500">
            WS1 Device ID: {deviceId} · {device.Platform} · {device.SerialNumber}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <CompliancePill status={device.ComplianceStatus} />
        </div>
      </div>

      {/* Success banner */}
      {actionSuccess && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 rounded-lg px-4 py-2.5 mb-4 text-sm">
          <CheckCircle2 size={16} />
          {actionSuccess}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: detail info */}
        <div className="lg:col-span-2 space-y-4">
          {/* Device info */}
          <SectionCard title="Device Information" icon={<Smartphone size={16} />}>
            <InfoRow label="Friendly Name" value={friendlyName} />
            <InfoRow label="Serial Number" value={device.SerialNumber} />
            <InfoRow label="UDID" value={device.Udid} />
            <InfoRow label="MAC Address" value={device.MacAddress} />
            <InfoRow label="Make" value={device.DeviceMake as string} />
            <InfoRow label="Model" value={device.DeviceModel as string} />
            <InfoRow label="Platform" value={device.Platform} />
            <InfoRow label="OS Version" value={device.OperatingSystem as string || device.OSVersion as string} />
            <InfoRow label="Ownership" value={device.Ownership} />
            <InfoRow label="Location Group" value={device.LocationGroupName} />
            <InfoRow label="Enrollment Status" value={device.EnrollmentStatus} />
            <InfoRow
              label="Enrollment Date"
              value={
                device.EnrollmentDate
                  ? new Date(device.EnrollmentDate as string).toLocaleDateString()
                  : undefined
              }
            />
            <InfoRow
              label="Last Seen"
              value={
                device.LastSeen
                  ? new Date(device.LastSeen as string).toLocaleString()
                  : undefined
              }
            />
            <InfoRow label="User" value={device.UserName} />
            <InfoRow label="Email" value={device.UserEmailAddress} />
          </SectionCard>

          {/* Compliance */}
          <SectionCard title="Compliance Policies" icon={<ShieldCheck size={16} />}>
            {!compliance ? (
              <div className="py-3 text-center">
                <button
                  onClick={loadCompliance}
                  disabled={loadingCompliance}
                  className="text-sm text-blue-600 hover:underline flex items-center gap-1.5 mx-auto"
                >
                  {loadingCompliance ? (
                    <RefreshCw size={13} className="animate-spin" />
                  ) : null}
                  Load compliance details
                </button>
              </div>
            ) : compliancePolicies.length === 0 ? (
              <p className="py-3 text-sm text-gray-400">No compliance policies found</p>
            ) : (
              <div className="divide-y">
                {compliancePolicies.map((policy, i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <span className="text-sm text-gray-800">{policy.PolicyName || `Policy ${i + 1}`}</span>
                    <CompliancePill status={policy.Status} />
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Profiles */}
          <SectionCard title="Installed Profiles" icon={<CreditCard size={16} />}>
            {!profiles ? (
              <div className="py-3 text-center">
                <button
                  onClick={loadProfiles}
                  disabled={loadingProfiles}
                  className="text-sm text-blue-600 hover:underline flex items-center gap-1.5 mx-auto"
                >
                  {loadingProfiles ? <RefreshCw size={13} className="animate-spin" /> : null}
                  Load profiles
                </button>
              </div>
            ) : profileList.length === 0 ? (
              <p className="py-3 text-sm text-gray-400">No profiles found</p>
            ) : (
              <div className="divide-y">
                {profileList.map((p, i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <div>
                      <div className="text-sm text-gray-800">{p.Name || `Profile ${i + 1}`}</div>
                      <div className="text-xs text-gray-400">{p.Type}</div>
                    </div>
                    <span
                      className={cn(
                        "text-xs px-2 py-0.5 rounded",
                        p.Status === "Assigned"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-gray-100 text-gray-500"
                      )}
                    >
                      {p.Status || "Unknown"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Apps */}
          <SectionCard title="Managed Apps" icon={<Package size={16} />}>
            {!apps ? (
              <div className="py-3 text-center">
                <button
                  onClick={loadApps}
                  disabled={loadingApps}
                  className="text-sm text-blue-600 hover:underline flex items-center gap-1.5 mx-auto"
                >
                  {loadingApps ? <RefreshCw size={13} className="animate-spin" /> : null}
                  Load apps
                </button>
              </div>
            ) : appList.length === 0 ? (
              <p className="py-3 text-sm text-gray-400">No managed apps found</p>
            ) : (
              <div className="divide-y max-h-64 overflow-y-auto">
                {appList.map((app, i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <div>
                      <div className="text-sm text-gray-800">{app.ApplicationName || `App ${i + 1}`}</div>
                      <div className="text-xs text-gray-400">{app.Version}</div>
                    </div>
                    <span className="text-xs text-gray-500">{app.Status}</span>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>
        </div>

        {/* Right: actions */}
        <div className="space-y-4">
          <div className="bg-white border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b bg-gray-50">
              <h3 className="font-medium text-gray-800 text-sm">Device Actions</h3>
            </div>
            <div className="p-4 space-y-2">
              <ActionButton
                icon={<RefreshCw size={15} />}
                label="Sync Device"
                description="Force device to check in and apply policies"
                loading={actionLoading === "sync"}
                onClick={() => runAction("sync", "Sync Device")}
              />
              <ActionButton
                icon={<Lock size={15} />}
                label="Lock Device"
                description="Remotely lock the screen"
                loading={actionLoading === "lock"}
                onClick={() => runAction("lock", "Lock Device")}
              />
              <ActionButton
                icon={<KeyRound size={15} />}
                label="Clear Passcode"
                description="Remove the device passcode/PIN"
                loading={actionLoading === "clear-passcode"}
                onClick={() => runAction("clear-passcode", "Clear Passcode")}
              />
              <div className="border-t pt-2 mt-2">
                <p className="text-xs text-gray-400 mb-2">Destructive actions</p>
                <ActionButton
                  icon={<RotateCcw size={15} />}
                  label="Enterprise Reset"
                  description="Reset to factory state keeping enrollment"
                  loading={actionLoading === "enterprise-reset"}
                  danger
                  onClick={() => runAction("enterprise-reset", "Enterprise Reset")}
                />
                <ActionButton
                  icon={<Trash2 size={15} />}
                  label="Enterprise Wipe"
                  description="Remove managed data only (BYOD safe)"
                  loading={actionLoading === "enterprise-wipe"}
                  danger
                  onClick={() => runAction("enterprise-wipe", "Enterprise Wipe")}
                />
                <ActionButton
                  icon={<Trash2 size={15} />}
                  label="Full Device Wipe"
                  description="Erase everything — irreversible"
                  loading={actionLoading === "wipe"}
                  danger
                  onClick={() => runAction("wipe", "Full Device Wipe")}
                />
                <ActionButton
                  icon={<LogOut size={15} />}
                  label="Unenroll"
                  description="Remove device from MDM management"
                  loading={actionLoading === "unenroll"}
                  danger
                  onClick={() => runAction("unenroll", "Unenroll")}
                />
              </div>
            </div>
          </div>

          {/* Send message */}
          <SendMessageCard deviceId={deviceId} deviceName={friendlyName} />
        </div>
      </div>
    </div>
  );
}

function ActionButton({
  icon,
  label,
  description,
  loading = false,
  danger = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  loading?: boolean;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={cn(
        "w-full flex items-start gap-3 p-3 rounded-lg border text-left transition-colors disabled:opacity-50",
        danger
          ? "border-red-100 hover:bg-red-50 hover:border-red-200"
          : "border-gray-100 hover:bg-gray-50"
      )}
    >
      <span className={cn("mt-0.5", danger ? "text-red-400" : "text-gray-400")}>
        {loading ? <RefreshCw size={15} className="animate-spin" /> : icon}
      </span>
      <div>
        <div className={cn("text-sm font-medium", danger ? "text-red-700" : "text-gray-800")}>
          {label}
        </div>
        <div className="text-xs text-gray-400">{description}</div>
      </div>
    </button>
  );
}

function SendMessageCard({ deviceId, deviceName }: { deviceId: number; deviceName: string }) {
  const [type, setType] = useState("Push");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!message.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await ws1Api.sendMessage(deviceId, type, message);
      setSent(true);
      setMessage("");
      setTimeout(() => setSent(false), 3000);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Send failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-white border rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b bg-gray-50">
        <MessageSquare size={16} className="text-gray-400" />
        <h3 className="font-medium text-gray-800 text-sm">Send Message</h3>
      </div>
      <div className="p-4 space-y-3">
        <select
          className="w-full border rounded-lg px-3 py-2 text-sm"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="Push">Push notification</option>
          <option value="Email">Email</option>
          <option value="SMS">SMS</option>
        </select>
        <textarea
          className="w-full border rounded-lg px-3 py-2 text-sm h-20 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder={`Message to ${deviceName}…`}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        {error && <p className="text-xs text-red-600">{error}</p>}
        {sent && <p className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 size={12} /> Sent!</p>}
        <button
          onClick={send}
          disabled={loading || !message.trim()}
          className="w-full py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? <RefreshCw size={13} className="animate-spin" /> : <MessageSquare size={13} />}
          Send
        </button>
      </div>
    </div>
  );
}
