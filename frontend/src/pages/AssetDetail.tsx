import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Edit, LogIn, LogOut, Plus, Trash2, Check } from "lucide-react";
import { assetsApi } from "../api/assets";
import { formatDate } from "../lib/utils";
import StatusBadge from "../components/StatusBadge";
import WarrantyBadge from "../components/WarrantyBadge";
import CheckoutModal from "../components/CheckoutModal";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-lg border mb-4">
      <h2 className="font-semibold text-gray-700 px-5 py-4 border-b text-sm uppercase tracking-wide">{title}</h2>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</dt>
      <dd className="mt-0.5 text-sm text-gray-900">{value || "—"}</dd>
    </div>
  );
}

export default function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [showCheckout, setShowCheckout] = useState(false);
  const [addingRepair, setAddingRepair] = useState(false);
  const [repairForm, setRepairForm] = useState({ description: "", vendor: "", cost: "", date: "", resolved: false });
  const [addingLicense, setAddingLicense] = useState(false);
  const [licenseForm, setLicenseForm] = useState({ software: "", license_key: "", expiry_date: "" });

  const { data: asset, isLoading } = useQuery({
    queryKey: ["asset", id],
    queryFn: () => assetsApi.get(id!),
    enabled: !!id,
  });

  function refetch() {
    qc.invalidateQueries({ queryKey: ["asset", id] });
    qc.invalidateQueries({ queryKey: ["assets"] });
  }

  async function handleCheckin() {
    if (!asset) return;
    await assetsApi.checkin(asset.id);
    refetch();
  }

  async function handleAddRepair() {
    if (!asset) return;
    await assetsApi.addRepair(asset.id, {
      description: repairForm.description,
      vendor: repairForm.vendor || undefined,
      cost: repairForm.cost ? (repairForm.cost as unknown as any) : undefined,
      date: repairForm.date || undefined,
      resolved: repairForm.resolved,
    });
    setAddingRepair(false);
    setRepairForm({ description: "", vendor: "", cost: "", date: "", resolved: false });
    refetch();
  }

  async function handleDeleteRepair(repairId: string) {
    await assetsApi.deleteRepair(repairId);
    refetch();
  }

  async function handleToggleRepair(repairId: string, resolved: boolean) {
    await assetsApi.updateRepair(repairId, { resolved: !resolved });
    refetch();
  }

  async function handleAddLicense() {
    if (!asset) return;
    await assetsApi.addLicense(asset.id, {
      software: licenseForm.software,
      license_key: licenseForm.license_key || undefined,
      expiry_date: licenseForm.expiry_date || undefined,
    });
    setAddingLicense(false);
    setLicenseForm({ software: "", license_key: "", expiry_date: "" });
    refetch();
  }

  async function handleDeleteLicense(licId: string) {
    await assetsApi.deleteLicense(licId);
    refetch();
  }

  if (isLoading) return <div className="p-8 text-gray-400">Loading…</div>;
  if (!asset) return <div className="p-8 text-gray-400">Asset not found</div>;

  return (
    <div className="p-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate("/assets")} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">{asset.asset_tag}</h1>
            <StatusBadge status={asset.status} />
          </div>
          <p className="text-sm text-gray-500 mt-0.5">{[asset.make, asset.model].filter(Boolean).join(" ")}</p>
        </div>
        <div className="flex gap-2">
          {asset.status === "active" ? (
            <button
              onClick={handleCheckin}
              className="flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg hover:bg-gray-50"
            >
              <LogIn size={14} /> Check In
            </button>
          ) : asset.status !== "retired" ? (
            <button
              onClick={() => setShowCheckout(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              <LogOut size={14} /> Check Out
            </button>
          ) : null}
          <Link
            to={`/assets/${asset.id}/edit`}
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Edit size={14} /> Edit
          </Link>
        </div>
      </div>

      {/* Asset Info */}
      <Section title="Details">
        <dl className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Field label="Asset Tag" value={asset.asset_tag} />
          <Field label="Serial Number" value={asset.serial_number} />
          <Field label="Make" value={asset.make} />
          <Field label="Model" value={asset.model} />
          <Field label="CPU" value={asset.cpu} />
          <Field label="RAM" value={asset.ram_gb ? `${asset.ram_gb} GB` : null} />
          <Field label="Storage" value={asset.storage_gb ? `${asset.storage_gb} GB ${asset.storage_type ?? ""}`.trim() : null} />
          <Field label="OS Version" value={asset.os_version} />
          <Field label="Location" value={asset.location} />
          <Field label="Department" value={asset.department} />
          <Field label="Cost Center" value={asset.cost_center} />
          <Field label="Assigned To" value={asset.assigned_to} />
          <Field label="Purchase Date" value={formatDate(asset.purchase_date)} />
          <Field label="Warranty Expiry" value={
            <span className="flex items-center gap-2">
              {formatDate(asset.warranty_expiry)}
              {asset.warranty_expiry && <WarrantyBadge expiry={asset.warranty_expiry} />}
            </span>
          } />
        </dl>
        {asset.notes && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1">Notes</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{asset.notes}</p>
          </div>
        )}
      </Section>

      {/* Repair History */}
      <Section title="Repair History">
        <div className="space-y-2 mb-3">
          {asset.repairs.length === 0 && !addingRepair && (
            <p className="text-sm text-gray-400">No repair records</p>
          )}
          {asset.repairs.map((r) => (
            <div key={r.id} className="flex items-start gap-3 p-3 rounded-lg border bg-gray-50 text-sm">
              <button onClick={() => handleToggleRepair(r.id, r.resolved)} className={`mt-0.5 shrink-0 ${r.resolved ? "text-green-500" : "text-gray-300 hover:text-green-400"}`}>
                <Check size={16} />
              </button>
              <div className="flex-1 min-w-0">
                <p className={`font-medium ${r.resolved ? "line-through text-gray-400" : "text-gray-800"}`}>{r.description}</p>
                <p className="text-gray-500 text-xs mt-0.5">
                  {[r.date && formatDate(r.date), r.vendor, r.cost && `$${r.cost}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button onClick={() => handleDeleteRepair(r.id)} className="text-gray-300 hover:text-red-400 shrink-0">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {addingRepair ? (
          <div className="border rounded-lg p-3 space-y-2">
            <input placeholder="Description *" value={repairForm.description} onChange={(e) => setRepairForm({ ...repairForm, description: e.target.value })} className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            <div className="flex gap-2">
              <input type="date" value={repairForm.date} onChange={(e) => setRepairForm({ ...repairForm, date: e.target.value })} className="border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <input placeholder="Vendor" value={repairForm.vendor} onChange={(e) => setRepairForm({ ...repairForm, vendor: e.target.value })} className="flex-1 border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <input placeholder="Cost" type="number" value={repairForm.cost} onChange={(e) => setRepairForm({ ...repairForm, cost: e.target.value })} className="w-24 border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setAddingRepair(false)} className="px-3 py-1 text-sm border rounded hover:bg-gray-50">Cancel</button>
              <button onClick={handleAddRepair} disabled={!repairForm.description} className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">Save</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setAddingRepair(true)} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700">
            <Plus size={14} /> Add repair record
          </button>
        )}
      </Section>

      {/* Software Licenses */}
      <Section title="Software Licenses">
        <div className="space-y-2 mb-3">
          {asset.licenses.length === 0 && !addingLicense && (
            <p className="text-sm text-gray-400">No licenses</p>
          )}
          {asset.licenses.map((lic) => (
            <div key={lic.id} className="flex items-center gap-3 p-3 rounded-lg border bg-gray-50 text-sm">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-800">{lic.software}</p>
                <p className="text-gray-500 text-xs mt-0.5">
                  {[lic.license_key && `Key: ${lic.license_key}`, lic.expiry_date && `Expires: ${formatDate(lic.expiry_date)}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button onClick={() => handleDeleteLicense(lic.id)} className="text-gray-300 hover:text-red-400 shrink-0">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        {addingLicense ? (
          <div className="border rounded-lg p-3 space-y-2">
            <input placeholder="Software name *" value={licenseForm.software} onChange={(e) => setLicenseForm({ ...licenseForm, software: e.target.value })} className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            <div className="flex gap-2">
              <input placeholder="License key" value={licenseForm.license_key} onChange={(e) => setLicenseForm({ ...licenseForm, license_key: e.target.value })} className="flex-1 border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <input type="date" value={licenseForm.expiry_date} onChange={(e) => setLicenseForm({ ...licenseForm, expiry_date: e.target.value })} className="border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setAddingLicense(false)} className="px-3 py-1 text-sm border rounded hover:bg-gray-50">Cancel</button>
              <button onClick={handleAddLicense} disabled={!licenseForm.software} className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">Save</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setAddingLicense(true)} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700">
            <Plus size={14} /> Add license
          </button>
        )}
      </Section>

      {/* Assignment History */}
      <Section title="Assignment History">
        {asset.assignment_history.length === 0 ? (
          <p className="text-sm text-gray-400">No assignment history</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 font-medium text-gray-600">Assigned To</th>
                <th className="text-left py-2 font-medium text-gray-600">Department</th>
                <th className="text-left py-2 font-medium text-gray-600">Checked Out</th>
                <th className="text-left py-2 font-medium text-gray-600">Checked In</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[...asset.assignment_history].reverse().map((h) => (
                <tr key={h.id}>
                  <td className="py-2 text-gray-800">{h.assigned_to}</td>
                  <td className="py-2 text-gray-500">{h.department || "—"}</td>
                  <td className="py-2 text-gray-500">{formatDate(h.checked_out)}</td>
                  <td className="py-2 text-gray-500">{h.checked_in ? formatDate(h.checked_in) : <span className="text-green-600 font-medium">Current</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>

      {showCheckout && (
        <CheckoutModal asset={asset} onClose={() => setShowCheckout(false)} onSuccess={refetch} />
      )}
    </div>
  );
}
