import type { ComponentProps, ReactNode } from "react";

export function Form(props: Omit<ComponentProps<"form">, "className">) {
  return <form className="flex flex-col gap-4" {...props} />;
}

export function FieldPair({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}
