interface DemoAccountsPanelProps {
  children: React.ReactNode;
}

export function DemoAccountsPanel({ children }: DemoAccountsPanelProps) {
  return (
    <div className="mt-6 opacity-50 transition-opacity duration-200 hover:opacity-70">
      <div className="rounded-lg border border-border/50 px-4 py-3">
        <p className="mb-2.5 text-center text-[0.65rem] font-medium tracking-widest text-muted-foreground uppercase">
          Demo Accounts
        </p>
        {children}
      </div>
    </div>
  );
}

interface DemoAccountButtonProps {
  label: string;
  detail?: string;
  onClick: () => void;
  disabled?: boolean;
  compact?: boolean;
}

export function DemoAccountButton({
  label,
  detail,
  onClick,
  disabled,
  compact,
}: DemoAccountButtonProps) {
  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="rounded-md border border-border/40 px-2.5 py-1 font-mono text-[0.65rem] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
      >
        {label}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="font-medium">{label}</span>
      {detail && (
        <span className="font-mono text-[0.65rem] text-muted-foreground/70">{detail}</span>
      )}
    </button>
  );
}
