import { api } from "../lib/auth";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface WS1DeviceId {
  Value: number;
}

export interface WS1Device {
  Id: WS1DeviceId;
  Udid: string;
  SerialNumber: string;
  MacAddress?: string;
  DeviceMake?: string;
  DeviceModel?: string;
  Platform?: string;
  OperatingSystem?: string;
  OSVersion?: string;
  FriendlyName?: string;
  DeviceFriendlyName?: string;
  UserName?: string;
  UserEmailAddress?: string;
  EnrollmentStatus?: string;
  ComplianceStatus?: "Compliant" | "NonCompliant" | "NotAvailable";
  ComplianceSummary?: { OverallStatus?: string };
  Ownership?: string;
  LocationGroupName?: string;
  LastSeen?: string;
  EnrollmentDate?: string;
  PhysicalMemory?: number;
  [key: string]: unknown;
}

export interface WS1SearchResponse {
  Devices: WS1Device[];
  Page: number;
  PageSize: number;
  Total: number;
}

export interface WS1Status {
  configured: boolean;
  server_url: string | null;
  auth_method: "oauth2" | "basic" | "none";
  api_key_set: boolean;
  group_id: string | null;
}

export interface SyncRequest {
  search_text?: string;
  platform?: string;
  group_id?: string;
  max_pages?: number;
  page_size?: number;
  dry_run?: boolean;
}

export interface SyncResult {
  created: number;
  updated: number;
  skipped: number;
  errors: number;
  dry_run: boolean;
  details: Array<{
    ws1_id?: number;
    serial?: string;
    action: string;
    asset_id?: string;
    fields?: Record<string, unknown>;
    error?: string;
    reason?: string;
  }>;
}

export interface BulkCommandResult {
  total: number;
  succeeded: number;
  failed: number;
  results: Array<{ device_id: number; status: string; error?: string }>;
}

// ---------------------------------------------------------------------------
// API calls
// ---------------------------------------------------------------------------

export const ws1Api = {
  status: () =>
    api.get<WS1Status>("/workspace-one/status").then((r) => r.data),

  testConnection: () =>
    api.post<{ ok: boolean; system_info: unknown }>("/workspace-one/test-connection").then((r) => r.data),

  listDevices: (params: {
    q?: string;
    platform?: string;
    ownership?: string;
    compliance_status?: string;
    group_id?: string;
    page?: number;
    page_size?: number;
  }) =>
    api
      .get<WS1SearchResponse>("/workspace-one/devices", { params })
      .then((r) => r.data),

  getDevice: (id: number) =>
    api.get<WS1Device>(`/workspace-one/devices/${id}`).then((r) => r.data),

  getCompliance: (id: number) =>
    api.get<unknown>(`/workspace-one/devices/${id}/compliance`).then((r) => r.data),

  getProfiles: (id: number) =>
    api.get<unknown>(`/workspace-one/devices/${id}/profiles`).then((r) => r.data),

  getApps: (id: number) =>
    api.get<unknown>(`/workspace-one/devices/${id}/apps`).then((r) => r.data),

  // Commands
  lock: (id: number) =>
    api.post<{ ok: boolean }>(`/workspace-one/devices/${id}/lock`).then((r) => r.data),

  wipe: (id: number) =>
    api.post<{ ok: boolean }>(`/workspace-one/devices/${id}/wipe`).then((r) => r.data),

  enterpriseWipe: (id: number) =>
    api.post<{ ok: boolean }>(`/workspace-one/devices/${id}/enterprise-wipe`).then((r) => r.data),

  enterpriseReset: (id: number) =>
    api.post<{ ok: boolean }>(`/workspace-one/devices/${id}/enterprise-reset`).then((r) => r.data),

  clearPasscode: (id: number) =>
    api.post<{ ok: boolean }>(`/workspace-one/devices/${id}/clear-passcode`).then((r) => r.data),

  sync: (id: number) =>
    api.post<{ ok: boolean }>(`/workspace-one/devices/${id}/sync`).then((r) => r.data),

  unenroll: (id: number) =>
    api.post<{ ok: boolean }>(`/workspace-one/devices/${id}/unenroll`).then((r) => r.data),

  sendMessage: (id: number, message_type: string, message: string) =>
    api
      .post<{ ok: boolean }>(`/workspace-one/devices/${id}/message`, { message_type, message })
      .then((r) => r.data),

  bulkCommand: (device_ids: number[], command: string) =>
    api
      .post<BulkCommandResult>("/workspace-one/devices/bulk-command", { device_ids, command })
      .then((r) => r.data),

  syncToAssets: (req: SyncRequest) =>
    api.post<SyncResult>("/workspace-one/sync-to-assets", req).then((r) => r.data),
};
