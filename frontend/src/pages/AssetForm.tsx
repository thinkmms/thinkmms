import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ArrowLeft } from "lucide-react";
import { assetsApi, type Asset } from "../api/assets";

type FormData = Omit<Asset, "id" | "created_at" | "updated_at" | "repairs" | "licenses" | "assignment_history">;

const FIELD_GROUPS = [
  {
    title: "Identification",
    fields: [
      { name: "asset_tag", label: "Asset Tag", required: true },
      { name: "serial_number", label: "Serial Number" },
      { name: "make", label: "Make" },
      { name: "model", label: "Model" },
    ],
  },
  {
    title: "Hardware",
    fields: [
      { name: "cpu", label: "CPU" },
      { name: "ram_gb", label: "RAM (GB)", type: "number" },
      { name: "storage_gb", label: "Storage (GB)", type: "number" },
      { name: "storage_type", label: "Storage Type", placeholder: "SSD / HDD / NVMe" },
      { name: "os_version", label: "OS Version" },
    ],
  },
  {
    title: "Assignment",
    fields: [
      { name: "assigned_to", label: "Assigned To" },
      { name: "department", label: "Department" },
      { name: "location", label: "Location" },
      { name: "cost_center", label: "Cost Center" },
    ],
  },
  {
    title: "Lifecycle",
    fields: [
      { name: "purchase_date", label: "Purchase Date", type: "date" },
      { name: "warranty_expiry", label: "Warranty Expiry", type: "date" },
    ],
  },
] as const;

const STATUS_OPTIONS = [
  { value: "available", label: "Available" },
  { value: "active", label: "Active" },
  { value: "in_repair", label: "In Repair" },
  { value: "retired", label: "Retired" },
];

export default function AssetForm() {
  const { id } = useParams<{ id: string }>();
  const isEditing = !!id;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: existing } = useQuery({
    queryKey: ["asset", id],
    queryFn: () => assetsApi.get(id!),
    enabled: isEditing,
  });

  const { register, handleSubmit, reset, formState: { isSubmitting, errors } } = useForm<FormData>({
    defaultValues: { status: "available" },
  });

  useEffect(() => {
    if (existing) reset(existing);
  }, [existing, reset]);

  async function onSubmit(data: FormData) {
    if (isEditing) {
      await assetsApi.update(id!, data);
    } else {
      const created = await assetsApi.create(data);
      qc.invalidateQueries({ queryKey: ["assets"] });
      navigate(`/assets/${created.id}`);
      return;
    }
    qc.invalidateQueries({ queryKey: ["asset", id] });
    qc.invalidateQueries({ queryKey: ["assets"] });
    navigate(`/assets/${id}`);
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(isEditing ? `/assets/${id}` : "/assets")} className="text-gray-400 hover:text-gray-600">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">{isEditing ? "Edit Asset" : "New Asset"}</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {FIELD_GROUPS.map((group) => (
          <div key={group.title} className="bg-white rounded-lg border p-5">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">{group.title}</h2>
            <div className="grid grid-cols-2 gap-4">
              {group.fields.map((field) => (
                <div key={field.name}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {field.label}
                    {"required" in field && field.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  <input
                    type={"type" in field ? field.type : "text"}
                    {...register(field.name as keyof FormData, { required: "required" in field && field.required ? "Required" : false })}
                    placeholder={"placeholder" in field ? field.placeholder : undefined}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {errors[field.name as keyof FormData] && (
                    <p className="text-red-500 text-xs mt-1">{errors[field.name as keyof FormData]?.message as string}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Status */}
        <div className="bg-white rounded-lg border p-5">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Status</h2>
          <select {...register("status")} className="border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-lg border p-5">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">Notes</h2>
          <textarea {...register("notes")} rows={3} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => navigate(isEditing ? `/assets/${id}` : "/assets")} className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
            {isSubmitting ? "Saving…" : isEditing ? "Save Changes" : "Create Asset"}
          </button>
        </div>
      </form>
    </div>
  );
}
