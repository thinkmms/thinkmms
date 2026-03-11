import { api } from "../lib/auth";

export interface Asset {
  id: string;
  asset_tag: string;
  serial_number: string | null;
  make: string | null;
  model: string | null;
  cpu: string | null;
  ram_gb: number | null;
  storage_gb: number | null;
  storage_type: string | null;
  os_version: string | null;
  status: "available" | "active" | "in_repair" | "retired";
  assigned_to: string | null;
  department: string | null;
  location: string | null;
  purchase_date: string | null;
  warranty_expiry: string | null;
  cost_center: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RepairRecord {
  id: string;
  asset_id: string;
  date: string | null;
  description: string;
  vendor: string | null;
  cost: string | null;
  resolved: boolean;
}

export interface SoftwareLicense {
  id: string;
  asset_id: string;
  software: string;
  license_key: string | null;
  expiry_date: string | null;
  notes: string | null;
}

export interface AssignmentHistory {
  id: string;
  asset_id: string;
  assigned_to: string;
  department: string | null;
  checked_out: string;
  checked_in: string | null;
  notes: string | null;
}

export interface AssetDetail extends Asset {
  repairs: RepairRecord[];
  licenses: SoftwareLicense[];
  assignment_history: AssignmentHistory[];
}

export interface AssetListResponse {
  items: Asset[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface AssetListParams {
  q?: string;
  status?: string;
  department?: string;
  location?: string;
  warranty_expiring_days?: number;
  page?: number;
  page_size?: number;
}

export const assetsApi = {
  list: (params: AssetListParams = {}) =>
    api.get<AssetListResponse>("/assets", { params }).then((r) => r.data),

  get: (id: string) =>
    api.get<AssetDetail>(`/assets/${id}`).then((r) => r.data),

  create: (data: Partial<Asset>) =>
    api.post<Asset>("/assets", data).then((r) => r.data),

  update: (id: string, data: Partial<Asset>) =>
    api.put<Asset>(`/assets/${id}`, data).then((r) => r.data),

  delete: (id: string) => api.delete(`/assets/${id}`),

  checkout: (id: string, data: { assigned_to: string; department?: string; notes?: string }) =>
    api.post<Asset>(`/assets/${id}/checkout`, data).then((r) => r.data),

  checkin: (id: string, data?: { notes?: string }) =>
    api.post<Asset>(`/assets/${id}/checkin`, data || {}).then((r) => r.data),

  warrantyAlerts: (days = 90) =>
    api.get<AssetListResponse>("/assets/alerts/warranty", { params: { days } }).then((r) => r.data),

  addRepair: (assetId: string, data: Partial<RepairRecord>) =>
    api.post<RepairRecord>(`/assets/${assetId}/repairs`, data).then((r) => r.data),

  updateRepair: (repairId: string, data: Partial<RepairRecord>) =>
    api.put<RepairRecord>(`/repairs/${repairId}`, data).then((r) => r.data),

  deleteRepair: (repairId: string) => api.delete(`/repairs/${repairId}`),

  addLicense: (assetId: string, data: Partial<SoftwareLicense>) =>
    api.post<SoftwareLicense>(`/assets/${assetId}/licenses`, data).then((r) => r.data),

  updateLicense: (licenseId: string, data: Partial<SoftwareLicense>) =>
    api.put<SoftwareLicense>(`/licenses/${licenseId}`, data).then((r) => r.data),

  deleteLicense: (licenseId: string) => api.delete(`/licenses/${licenseId}`),
};
