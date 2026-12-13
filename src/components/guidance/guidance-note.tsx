import { cn } from "@/lib/utils";

type GuidanceNoteProps = {
  children: React.ReactNode;
  className?: string;
};

/** Subtle contextual guidance for action pages. */
export function GuidanceNote({ children, className }: GuidanceNoteProps) {
  return (
    <aside
      className={cn(
        "rounded-lg border border-border/70 bg-muted/40 px-4 py-3 text-sm leading-6 text-muted-foreground",
        className,
      )}
    >
      {children}
    </aside>
  );
}
