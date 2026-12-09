import { Loader2 } from "lucide-react";

export function LoadingSpinner({
  label = "Loading cricket data...",
  size = "md",
}: {
  label?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-8 w-8" : "h-6 w-6";

  return (
    <div className="flex items-center justify-center gap-3 py-8 text-slate-300">
      <Loader2 className={`${sizeClass} animate-spin text-sky-400`} />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
