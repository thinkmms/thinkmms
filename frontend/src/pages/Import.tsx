import { useState, useRef } from "react";
import { Upload, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { api } from "../lib/auth";

interface PreviewRow {
  row: number;
  data: Record<string, unknown>;
  errors: string[];
}

interface PreviewResult {
  total_rows: number;
  valid_rows: number;
  invalid_rows: number;
  rows: PreviewRow[];
}

interface ConfirmResult {
  created: number;
  updated: number;
  skipped: number;
  errors: { row: number; errors: string[] }[];
}

export default function Import() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [result, setResult] = useState<ConfirmResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) selectFile(f);
  }

  function selectFile(f: File) {
    setFile(f);
    setPreview(null);
    setResult(null);
    setError("");
  }

  async function handlePreview() {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<PreviewResult>("/import/preview", fd);
      setPreview(res.data);
    } catch (e: any) {
      setError(e.response?.data?.detail || "Failed to parse file");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post<ConfirmResult>("/import/confirm", fd);
      setResult(res.data);
      setPreview(null);
    } catch (e: any) {
      setError(e.response?.data?.detail || "Import failed");
    } finally {
      setLoading(false);
    }
  }

  const COLUMNS = ["asset_tag", "serial_number", "make", "model", "cpu", "ram_gb", "storage_gb", "storage_type", "os_version", "status", "assigned_to", "department", "location", "purchase_date", "warranty_expiry", "cost_center", "notes"];

  return (
    <div className="p-8 max-w-5xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Import Assets</h1>
      <p className="text-sm text-gray-500 mb-6">Upload a CSV or Excel file to bulk import or update assets.</p>

      {/* Column hints */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 text-sm">
        <p className="font-medium text-blue-800 mb-1">Supported columns</p>
        <p className="text-blue-700 text-xs leading-relaxed">{COLUMNS.join(", ")}</p>
        <p className="text-blue-600 text-xs mt-1">Column names are case-insensitive. <strong>asset_tag</strong> is required. Existing assets with the same asset_tag will be updated.</p>
      </div>

      {/* Upload zone */}
      {!result && (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-gray-300 rounded-lg p-10 text-center cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors mb-4"
        >
          <Upload size={32} className="mx-auto text-gray-400 mb-3" />
          {file ? (
            <p className="text-sm font-medium text-gray-700">{file.name}</p>
          ) : (
            <>
              <p className="text-sm font-medium text-gray-700">Drop a CSV or Excel file here</p>
              <p className="text-xs text-gray-400 mt-1">or click to browse</p>
            </>
          )}
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => e.target.files?.[0] && selectFile(e.target.files[0])} />
        </div>
      )}

      {file && !preview && !result && (
        <button
          onClick={handlePreview}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Parsing…" : "Preview Import"}
        </button>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {/* Preview */}
      {preview && (
        <div className="mt-4">
          <div className="flex items-center gap-6 mb-4">
            <span className="flex items-center gap-1.5 text-sm text-green-700"><CheckCircle size={16} />{preview.valid_rows} valid rows</span>
            {preview.invalid_rows > 0 && (
              <span className="flex items-center gap-1.5 text-sm text-red-600"><XCircle size={16} />{preview.invalid_rows} invalid rows (will be skipped)</span>
            )}
          </div>

          <div className="bg-white rounded-lg border overflow-hidden mb-4">
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-gray-50 border-b">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Row</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Asset Tag</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Make / Model</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Status</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {preview.rows.map((row) => (
                    <tr key={row.row} className={row.errors.length ? "bg-red-50" : ""}>
                      <td className="px-3 py-2 text-gray-500">{row.row}</td>
                      <td className="px-3 py-2 font-medium">{String(row.data.asset_tag ?? "—")}</td>
                      <td className="px-3 py-2 text-gray-600">{[row.data.make, row.data.model].filter(Boolean).join(" ") || "—"}</td>
                      <td className="px-3 py-2 text-gray-600">{String(row.data.status ?? "—")}</td>
                      <td className="px-3 py-2">
                        {row.errors.length > 0 ? (
                          <span className="text-red-600 flex items-center gap-1"><AlertCircle size={12} />{row.errors.join("; ")}</span>
                        ) : (
                          <span className="text-green-600"><CheckCircle size={12} /></span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => { setPreview(null); setFile(null); }} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
            <button
              onClick={handleConfirm}
              disabled={loading || preview.valid_rows === 0}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? "Importing…" : `Import ${preview.valid_rows} assets`}
            </button>
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="mt-4 bg-white rounded-lg border p-6">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle size={20} className="text-green-600" />
            <h2 className="font-semibold text-gray-900">Import Complete</h2>
          </div>
          <div className="flex gap-8 text-sm mb-4">
            <div><span className="text-2xl font-bold text-green-600">{result.created}</span><p className="text-gray-500">Created</p></div>
            <div><span className="text-2xl font-bold text-blue-600">{result.updated}</span><p className="text-gray-500">Updated</p></div>
            <div><span className="text-2xl font-bold text-gray-400">{result.skipped}</span><p className="text-gray-500">Skipped</p></div>
          </div>
          <button onClick={() => { setResult(null); setFile(null); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            Import Another File
          </button>
        </div>
      )}
    </div>
  );
}
