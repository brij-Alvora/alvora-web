import { BrandLockup } from "@/components/brand/alvora-mark";

type AuthShellProps = {
  title: string;
  description: string;
  note?: string;
  children: React.ReactNode;
};

export function AuthShell({
  title,
  description,
  note,
  children,
}: AuthShellProps) {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <BrandLockup href="/" size="lg" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
          {note ? (
            <p className="text-xs leading-5 text-muted-foreground">{note}</p>
          ) : null}
        </div>
        <div className="rounded-xl border border-border bg-card/80 p-6 shadow-sm backdrop-blur-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
