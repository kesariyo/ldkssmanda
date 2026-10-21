import type { ReactNode } from "react";
import { Brand } from "@/components/Brand";

export function AuthLayout({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-navy text-navy-foreground">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
        <div className="mb-8">
          <Brand />
        </div>
        <div className="rounded-2xl bg-card p-6 text-card-foreground shadow-xl sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm opacity-85">{footer}</div>}
      </div>
    </div>
  );
}
