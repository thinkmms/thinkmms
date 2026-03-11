import { cn, warrantyStatus } from "../lib/utils";

const colorMap: Record<string, string> = {
  red: "bg-red-100 text-red-700",
  amber: "bg-amber-100 text-amber-700",
  green: "bg-green-100 text-green-700",
  gray: "bg-gray-100 text-gray-500",
};

export default function WarrantyBadge({ expiry }: { expiry: string | null | undefined }) {
  const { label, color } = warrantyStatus(expiry);
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded text-xs font-medium", colorMap[color])}>
      {label}
    </span>
  );
}
