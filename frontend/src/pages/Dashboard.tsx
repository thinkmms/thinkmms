import { useQuery } from "@tanstack/react-query";
import { Monitor, AlertTriangle, CheckCircle, Wrench, Archive } from "lucide-react";
import { Link } from "react-router-dom";
import { assetsApi } from "../api/assets";
import { formatDate } from "../lib/utils";
import StatusBadge from "../components/StatusBadge";
import WarrantyBadge from "../components/WarrantyBadge";

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number | string; icon: React.ElementType; color: string }) {
  return (
    <div className="bg-white rounded-lg border p-5 flex items-center gap-4">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: all } = useQuery({ queryKey: ["assets", "all"], queryFn: () => assetsApi.list({ page_size: 1 }) });
  const { data: active } = useQuery({ queryKey: ["assets", "active"], queryFn: () => assetsApi.list({ status: "active", page_size: 1 }) });
  const { data: available } = useQuery({ queryKey: ["assets", "available"], queryFn: () => assetsApi.list({ status: "available", page_size: 1 }) });
  const { data: inRepair } = useQuery({ queryKey: ["assets", "in_repair"], queryFn: () => assetsApi.list({ status: "in_repair", page_size: 1 }) });
  const { data: alerts } = useQuery({ queryKey: ["warranty-alerts"], queryFn: () => assetsApi.warrantyAlerts(90) });

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Assets" value={all?.total ?? "—"} icon={Monitor} color="bg-blue-500" />
        <StatCard label="Checked Out" value={active?.total ?? "—"} icon={CheckCircle} color="bg-green-500" />
        <StatCard label="Available" value={available?.total ?? "—"} icon={Archive} color="bg-gray-400" />
        <StatCard label="In Repair" value={inRepair?.total ?? "—"} icon={Wrench} color="bg-amber-500" />
      </div>

      {/* Warranty alerts */}
      <div className="bg-white rounded-lg border">
        <div className="flex items-center gap-2 px-5 py-4 border-b">
          <AlertTriangle size={18} className="text-amber-500" />
          <h2 className="font-semibold text-gray-800">Warranty Alerts</h2>
          {alerts && alerts.total > 0 && (
            <span className="ml-auto text-sm text-amber-600 font-medium">{alerts.total} asset{alerts.total !== 1 ? "s" : ""} expiring within 90 days</span>
          )}
        </div>
        {!alerts || alerts.items.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-gray-400">No upcoming warranty expirations</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-5 py-3 font-medium text-gray-600">Asset Tag</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-600">Make / Model</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-600">Assigned To</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-600">Warranty Expiry</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-600">Remaining</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {alerts.items.map((asset) => (
                  <tr key={asset.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <Link to={`/assets/${asset.id}`} className="text-blue-600 hover:underline font-medium">
                        {asset.asset_tag}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{[asset.make, asset.model].filter(Boolean).join(" ") || "—"}</td>
                    <td className="px-5 py-3 text-gray-600">{asset.assigned_to || "—"}</td>
                    <td className="px-5 py-3"><StatusBadge status={asset.status} /></td>
                    <td className="px-5 py-3 text-gray-600">{formatDate(asset.warranty_expiry)}</td>
                    <td className="px-5 py-3"><WarrantyBadge expiry={asset.warranty_expiry} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {alerts && alerts.total > alerts.items.length && (
          <div className="px-5 py-3 border-t">
            <Link to="/assets?warranty_expiring_days=90" className="text-sm text-blue-600 hover:underline">
              View all {alerts.total} expiring assets →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
