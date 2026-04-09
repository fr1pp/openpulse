import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

interface LogoProps {
  size?: "sm" | "lg";
  className?: string;
}

export function Logo({ size = "sm", className }: LogoProps) {
  return (
    <Link
      to="/"
      aria-label="openpulse — go to home"
      className={cn(
        "flex items-center font-display font-semibold tracking-tight transition-opacity hover:opacity-75",
        "focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring",
        size === "sm" ? "text-lg" : "text-2xl",
        className
      )}
    >
      <span className="text-foreground">open</span>
      <span className="text-brand">pulse</span>
    </Link>
  );
}
