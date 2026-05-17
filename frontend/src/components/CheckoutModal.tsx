import { useState } from "react";
import { useForm } from "react-hook-form";
import { X } from "lucide-react";
import type { Asset } from "../api/assets";
import { assetsApi } from "../api/assets";

interface Props {
  asset: Asset;
  onClose: () => void;
  onSuccess: () => void;
}

interface CheckoutForm {
  assigned_to: string;
  department: string;
  notes: string;
}

export default function CheckoutModal({ asset, onClose, onSuccess }: Props) {
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { isSubmitting } } = useForm<CheckoutForm>({
    defaultValues: { department: asset.department ?? "" },
  });

  async function onSubmit(data: CheckoutForm) {
    try {
      await assetsApi.checkout(asset.id, {
        assigned_to: data.assigned_to,
        department: data.department || undefined,
        notes: data.notes || undefined,
      });
      onSuccess();
      onClose();
    } catch {
      setError("Failed to check out asset");
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Check Out — {asset.asset_tag}</h2>
          <button onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Assign to *</label>
            <input
              {...register("assigned_to", { required: true })}
              className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Employee name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
            <input
              {...register("department")}
              className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              {...register("notes")}
              rows={2}
              className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm border rounded-md hover:bg-gray-50">Cancel</button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
            >
              Check Out
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
