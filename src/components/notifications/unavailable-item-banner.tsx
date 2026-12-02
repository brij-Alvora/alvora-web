import { ITEM_UNAVAILABLE_MESSAGE } from "@/lib/notifications/missing-target";

export function UnavailableItemBanner({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p
      role="status"
      className="rounded-xl border border-border bg-secondary/60 px-4 py-3 text-sm text-foreground"
    >
      {ITEM_UNAVAILABLE_MESSAGE}
    </p>
  );
}
