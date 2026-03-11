import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, differenceInDays, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr), "MMM d, yyyy");
  } catch {
    return dateStr;
  }
}

export function warrantyStatus(expiryDate: string | null | undefined): {
  label: string;
  color: string;
  days: number | null;
} {
  if (!expiryDate) return { label: "No warranty", color: "gray", days: null };
  const days = differenceInDays(parseISO(expiryDate), new Date());
  if (days < 0) return { label: "Expired", color: "red", days };
  if (days <= 30) return { label: `${days}d left`, color: "red", days };
  if (days <= 90) return { label: `${days}d left`, color: "amber", days };
  return { label: `${days}d left`, color: "green", days };
}

export const STATUS_LABELS: Record<string, string> = {
  available: "Available",
  active: "Active",
  in_repair: "In Repair",
  retired: "Retired",
};

export const STATUS_COLORS: Record<string, string> = {
  available: "bg-green-100 text-green-800",
  active: "bg-blue-100 text-blue-800",
  in_repair: "bg-amber-100 text-amber-800",
  retired: "bg-gray-100 text-gray-600",
};
