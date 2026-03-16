import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Download,
  Search,
  ChevronLeft,
  ChevronRight,
  Lock,
  Trash2,
  RotateCcw,
  LogOut,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Minus,
  Filter,
} from "lucide-react";
import { ws1Api, WS1Device, WS1Status, SyncResult } from "../api/workspaceOne";
import { cn } from "../lib/utils";

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function ComplianceBadge({ status }: { status?: string }) {
  if (!status || status === "NotAvailable")
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-500">
        <Minus size={10} /> N/A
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

function EnrollmentBadge({ status }: { status?: string }) {
  const color =
    status === "Enrolled"
      ? "bg-blue-100 text-blue-700"
      : status === "Unenrolled"
      ? "bg-gray-100 text-gray-500"
      : "bg-yellow-100 text-yellow-700";
  return (
    <span className={cn("inline-flex px-2 py-0.5 rounded text-xs", color)}>
      {status || "Unknown"}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Sync modal
// ---------------------------------------------------------------------------

function SyncModal({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (result: SyncResult) => void;
}) {
  const [platform, setPlatform] = useState("");
  const [searchText, setSearchText] = useState("");
  const [maxPages, setMaxPages] = useState(10);
  const [dryRun, setDryRun] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSync() {
    setLoading(true);
    setError(null);
    try {
      const result = await ws1Api.syncToAssets({
        search_text: searchText,
        platform: platform || undefined,
        max_pages: maxPages,
        page_size: 100,
        dry_run: dryRun,
      });
      onDone(result);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Sync failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold mb-4">Sync WS1 Devices → Local Assets</h2>

        <div className="space-y-3 mb-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search text (optional)
            </label>
            <input
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. user email, serial…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
            <select
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
            >
              <option value="">All platforms</option>
              <option value="Windows">Windows</option>
              <option value="Apple">Apple (macOS / iOS)</option>
              <option value="Android">Android</option>
              <option value="ChromeOS">ChromeOS</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max pages to fetch ({(maxPages * 100).toLocaleString()} devices max)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={maxPages}
              onChange={(e) => setMaxPages(Number(e.target.value))}
            />
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
              className="rounded"
            />
            Dry run (preview without writing)
          </label>
        </div>

        {error && (
          <p className="text-sm text-red-600 mb-3 bg-red-50 rounded p-2">{error}</p>
        )}

        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-lg border hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSync}
            disabled={loading}
            className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
            {dryRun ? "Preview sync" : "Start sync"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sync results modal
// ---------------------------------------------------------------------------

function SyncResultModal({
  result,
  onClose,
}: {
  result: SyncResult;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-6">
        <h2 className="text-lg font-semibold mb-4">
          {result.dry_run ? "Sync Preview" : "Sync Complete"}
        </h2>
        <div className="grid grid-cols-4 gap-3 mb-5">
          {[
            { label: "Created", value: result.created, color: "text-green-600" },
            { label: "Updated", value: result.updated, color: "text-blue-600" },
            { label: "Skipped", value: result.skipped, color: "text-yellow-600" },
            { label: "Errors", value: result.errors, color: "text-red-600" },
          ].map(({ label, value, color }) => (
            <div key={label} className="text-center p-3 bg-gray-50 rounded-lg">
              <div className={cn("text-2xl font-bold", color)}>{value}</div>
              <div className="text-xs text-gray-500 mt-1">{label}</div>
            </div>
          ))}
        </div>
        {result.errors > 0 && (
          <div className="mb-4 max-h-40 overflow-y-auto text-xs bg-red-50 rounded p-2 space-y-1">
            {result.details
              .filter((d) => d.action === "error")
              .map((d, i) => (
                <div key={i} className="text-red-700">
                  {d.error}
                </div>
              ))}
          </div>
        )}
        <button
          onClick={onClose}
          className="w-full py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          Close
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Message modal
// ---------------------------------------------------------------------------

function MessageModal({
  device,
  onClose,
}: {
  device: WS1Device;
  onClose: () => void;
}) {
  const [type, setType] = useState("Push");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    if (!message.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await ws1Api.sendMessage(device.Id.Value, type, message);
      setSent(true);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to send message";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold mb-1">Send Message</h2>
        <p className="text-sm text-gray-500 mb-4">
          To: {device.FriendlyName || device.SerialNumber}
        </p>
        {sent ? (
          <div className="text-center py-6">
            <CheckCircle2 size={40} className="text-green-500 mx-auto mb-2" />
            <p className="text-green-700 font-medium">Message sent!</p>
            <button
              onClick={onClose}
              className="mt-4 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Close
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="Push">Push notification</option>
                  <option value="Email">Email</option>
                  <option value="SMS">SMS</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                <textarea
                  className="w-full border rounded-lg px-3 py-2 text-sm h-24 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Enter your message…"
                />
              </div>
            </div>
            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
            <div className="flex gap-3 justify-end">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm rounded-lg border hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleSend}
                disabled={loading || !message.trim()}
                className="px-4 py-2 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? <RefreshCw size={14} className="animate-spin" /> : <MessageSquare size={14} />}
                Send
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function WorkspaceOne() {
  const navigate = useNavigate();
  const [ws1Status, setWs1Status] = useState<WS1Status | null>(null);
  const [connectionOk, setConnectionOk] = useState<boolean | null>(null);
  const [testing, setTesting] = useState(false);

  const [devices, setDevices] = useState<WS1Device[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 50;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchText, setSearchText] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [filterCompliance, setFilterCompliance] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("");

  const [showSyncModal, setShowSyncModal] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [messageTarget, setMessageTarget] = useState<WS1Device | null>(null);

  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Load status on mount
  useEffect(() => {
    ws1Api.status().then(setWs1Status).catch(() => {});
  }, []);

  const loadDevices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await ws1Api.listDevices({
        q: searchText || undefined,
        compliance_status: filterCompliance || undefined,
        platform: filterPlatform || undefined,
        page,
        page_size: PAGE_SIZE,
      });
      setDevices(resp?.Devices || []);
      setTotal(resp?.Total || 0);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to load devices";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [searchText, filterCompliance, filterPlatform, page]);

  useEffect(() => {
    if (ws1Status?.configured) loadDevices();
  }, [ws1Status, loadDevices]);

  async function testConnection() {
    setTesting(true);
    try {
      await ws1Api.testConnection();
      setConnectionOk(true);
    } catch {
      setConnectionOk(false);
    } finally {
      setTesting(false);
    }
  }

  function handleSearch() {
    setSearchText(searchInput);
    setPage(0);
  }

  async function runAction(deviceId: number, action: string, label: string) {
    const key = `${deviceId}-${action}`;
    if (
      ["wipe", "enterprise-wipe", "unenroll"].includes(action) &&
      !confirm(`Are you sure you want to ${label} this device?`)
    )
      return;

    setActionLoading(key);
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
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        `${label} failed`;
      alert(msg);
    } finally {
      setActionLoading(null);
    }
  }

  const pages = Math.ceil(total / PAGE_SIZE);

  // ---------------------------------------------------------------------------
  // Not configured state
  // ---------------------------------------------------------------------------
  if (ws1Status && !ws1Status.configured) {
    return (
      <div className="p-8 max-w-xl mx-auto mt-16 text-center">
        <WifiOff size={48} className="text-gray-300 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Workspace ONE not configured</h1>
        <p className="text-gray-500 mb-4">
          Add your WS1 credentials to the <code className="bg-gray-100 px-1 rounded">.env</code>{" "}
          file and restart the server.
        </p>
        <div className="text-left bg-gray-900 text-green-400 rounded-lg p-4 text-sm font-mono space-y-1">
          <div>WS1_SERVER_URL=https://your-tenant.awmdm.com</div>
          <div>WS1_API_KEY=your-tenant-code</div>
          <div>WS1_USERNAME=admin</div>
          <div>WS1_PASSWORD=secret</div>
          <div>WS1_GROUP_ID=12345</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Workspace ONE</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {total > 0 ? `${total.toLocaleString()} devices` : "Device management"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Connection test */}
          <button
            onClick={testConnection}
            disabled={testing}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-lg text-sm border transition-colors",
              connectionOk === true
                ? "border-green-300 bg-green-50 text-green-700"
                : connectionOk === false
                ? "border-red-300 bg-red-50 text-red-700"
                : "border-gray-300 hover:bg-gray-50 text-gray-600"
            )}
          >
            {testing ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : connectionOk === true ? (
              <Wifi size={14} />
            ) : connectionOk === false ? (
              <WifiOff size={14} />
            ) : (
              <Wifi size={14} />
            )}
            {testing ? "Testing…" : connectionOk === true ? "Connected" : connectionOk === false ? "Failed" : "Test connection"}
          </button>

          <button
            onClick={() => setShowSyncModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700"
          >
            <Download size={14} />
            Sync to Assets
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border mb-4 p-4 flex flex-wrap gap-3">
        <div className="flex-1 min-w-48 flex gap-2">
          <input
            className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search serial, user, device name…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          />
          <button
            onClick={handleSearch}
            className="px-3 py-2 border rounded-lg hover:bg-gray-50 text-gray-500"
          >
            <Search size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Filter size={14} />
        </div>

        <select
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={filterPlatform}
          onChange={(e) => { setFilterPlatform(e.target.value); setPage(0); }}
        >
          <option value="">All platforms</option>
          <option value="Windows">Windows</option>
          <option value="Apple">Apple</option>
          <option value="Android">Android</option>
          <option value="ChromeOS">ChromeOS</option>
        </select>

        <select
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={filterCompliance}
          onChange={(e) => { setFilterCompliance(e.target.value); setPage(0); }}
        >
          <option value="">All compliance</option>
          <option value="Compliant">Compliant</option>
          <option value="NonCompliant">Non-Compliant</option>
          <option value="NotAvailable">Not Available</option>
        </select>

        <button
          onClick={loadDevices}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-2 border rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 rounded-lg p-3 mb-4 text-sm">
          <AlertTriangle size={16} />
          {error}
        </div>
      )}

      {/* Device table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Serial</th>
                <th className="px-4 py-3">Platform / OS</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Enrollment</th>
                <th className="px-4 py-3">Compliance</th>
                <th className="px-4 py-3">Last Seen</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">
                    <RefreshCw size={20} className="animate-spin mx-auto mb-2" />
                    Loading devices…
                  </td>
                </tr>
              ) : devices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-400">
                    No devices found
                  </td>
                </tr>
              ) : (
                devices.map((device) => {
                  const deviceId = device.Id?.Value;
                  const friendlyName = device.FriendlyName || device.DeviceFriendlyName;
                  const isActing = actionLoading?.startsWith(`${deviceId}-`);
                  return (
                    <tr
                      key={deviceId}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <button
                          onClick={() => navigate(`/workspace-one/${deviceId}`)}
                          className="font-medium text-blue-600 hover:underline text-left"
                        >
                          {friendlyName || device.SerialNumber || `Device ${deviceId}`}
                        </button>
                        <div className="text-xs text-gray-400">
                          {device.DeviceMake} {device.DeviceModel}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-600">
                        {device.SerialNumber || "—"}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        <div>{device.Platform || "—"}</div>
                        <div className="text-xs text-gray-400">{device.OperatingSystem || device.OSVersion}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-gray-800">{device.UserName || "—"}</div>
                        <div className="text-xs text-gray-400">{device.UserEmailAddress}</div>
                      </td>
                      <td className="px-4 py-3">
                        <EnrollmentBadge status={device.EnrollmentStatus} />
                      </td>
                      <td className="px-4 py-3">
                        <ComplianceBadge status={device.ComplianceStatus} />
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">
                        {device.LastSeen
                          ? new Date(device.LastSeen).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <ActionBtn
                            icon={<Lock size={13} />}
                            label="Lock"
                            disabled={isActing}
                            onClick={() => runAction(deviceId, "lock", "lock")}
                          />
                          <ActionBtn
                            icon={<RotateCcw size={13} />}
                            label="Sync"
                            disabled={isActing}
                            onClick={() => runAction(deviceId, "sync", "sync")}
                          />
                          <ActionBtn
                            icon={<MessageSquare size={13} />}
                            label="Message"
                            disabled={isActing}
                            onClick={() => setMessageTarget(device)}
                          />
                          <ActionBtn
                            icon={<Trash2 size={13} />}
                            label="Enterprise Wipe"
                            danger
                            disabled={isActing}
                            onClick={() => runAction(deviceId, "enterprise-wipe", "enterprise wipe")}
                          />
                          <ActionBtn
                            icon={<LogOut size={13} />}
                            label="Unenroll"
                            danger
                            disabled={isActing}
                            onClick={() => runAction(deviceId, "unenroll", "unenroll")}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-gray-50">
            <span className="text-sm text-gray-500">
              Page {page + 1} of {pages} ({total.toLocaleString()} devices)
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => p - 1)}
                disabled={page === 0}
                className="p-1.5 border rounded hover:bg-white disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= pages - 1}
                className="p-1.5 border rounded hover:bg-white disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {showSyncModal && (
        <SyncModal
          onClose={() => setShowSyncModal(false)}
          onDone={(result) => {
            setShowSyncModal(false);
            setSyncResult(result);
          }}
        />
      )}
      {syncResult && (
        <SyncResultModal result={syncResult} onClose={() => setSyncResult(null)} />
      )}
      {messageTarget && (
        <MessageModal device={messageTarget} onClose={() => setMessageTarget(null)} />
      )}
    </div>
  );
}

// Small icon button
function ActionBtn({
  icon,
  label,
  danger = false,
  disabled = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "p-1.5 rounded border text-xs transition-colors disabled:opacity-40",
        danger
          ? "border-red-200 text-red-500 hover:bg-red-50"
          : "border-gray-200 text-gray-500 hover:bg-gray-100"
      )}
    >
      {icon}
    </button>
  );
}
