import { useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Plus, Search, X, ChevronLeft, ChevronRight } from "lucide-react";
import { assetsApi, type Asset } from "../api/assets";
import { formatDate } from "../lib/utils";
import StatusBadge from "../components/StatusBadge";
import WarrantyBadge from "../components/WarrantyBadge";

const col = createColumnHelper<Asset>();

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "available", label: "Available" },
  { value: "active", label: "Active" },
  { value: "in_repair", label: "In Repair" },
  { value: "retired", label: "Retired" },
];

export default function Assets() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 50;

  const { data, isLoading } = useQuery({
    queryKey: ["assets", search, status, page],
    queryFn: () =>
      assetsApi.list({ q: search || undefined, status: status || undefined, page, page_size: PAGE_SIZE }),
    placeholderData: (prev) => prev,
  });

  const columns = [
    col.accessor("asset_tag", {
      header: "Asset Tag",
      cell: (info) => (
        <Link to={`/assets/${info.row.original.id}`} className="text-blue-600 hover:underline font-medium">
          {info.getValue()}
        </Link>
      ),
    }),
    col.accessor("serial_number", { header: "Serial #", cell: (i) => i.getValue() || "—" }),
    col.display({
      id: "make_model",
      header: "Make / Model",
      cell: (info) => [info.row.original.make, info.row.original.model].filter(Boolean).join(" ") || "—",
    }),
    col.accessor("os_version", { header: "OS", cell: (i) => i.getValue() || "—" }),
    col.accessor("status", { header: "Status", cell: (i) => <StatusBadge status={i.getValue()} /> }),
    col.accessor("assigned_to", { header: "Assigned To", cell: (i) => i.getValue() || "—" }),
    col.accessor("department", { header: "Department", cell: (i) => i.getValue() || "—" }),
    col.accessor("location", { header: "Location", cell: (i) => i.getValue() || "—" }),
    col.accessor("warranty_expiry", {
      header: "Warranty",
      cell: (i) => <WarrantyBadge expiry={i.getValue()} />,
    }),
    col.accessor("purchase_date", { header: "Purchased", cell: (i) => formatDate(i.getValue()) }),
  ];

  const table = useReactTable({
    data: data?.items ?? [],
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  const handleSearch = useCallback((val: string) => {
    setSearch(val);
    setPage(1);
  }, []);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Assets</h1>
        <Link
          to="/assets/new"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus size={16} />
          Add Asset
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search assets…"
            className="w-full pl-9 pr-8 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {search && (
            <button onClick={() => handleSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
        </div>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b bg-gray-50">
                  {hg.headers.map((header) => (
                    <th key={header.id} className="text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y">
              {isLoading ? (
                <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-gray-400">No assets found</td></tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/assets/${row.original.id}`)}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t text-sm text-gray-600">
            <span>
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, data.total)} of {data.total} assets
            </span>
            <div className="flex gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={page === data.pages}
                className="p-1 rounded hover:bg-gray-100 disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {data && (
        <p className="mt-2 text-xs text-gray-400">{data.total} total asset{data.total !== 1 ? "s" : ""}</p>
      )}
    </div>
  );
}
