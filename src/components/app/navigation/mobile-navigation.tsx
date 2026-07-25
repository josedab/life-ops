import {
  BarChart3,
  ClipboardCheck,
  Database,
  Gauge,
  Radio,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function MobileNavigation({
  pathname,
  dashboardId,
  trackerId,
  onOpenData,
}: {
  pathname: string;
  dashboardId?: string;
  trackerId?: string;
  onOpenData: () => void;
}) {
  return (
    <nav
      className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-2xl border border-[var(--line-strong)] bg-[color-mix(in_srgb,var(--paper)_92%,transparent)] p-1.5 shadow-[0_12px_40px_rgba(16,20,19,0.16)] backdrop-blur-xl lg:hidden"
      aria-label="Primary navigation"
    >
      <MobileNavItem
        href="/"
        label="Home"
        active={pathname === "/"}
        icon={<Gauge className="size-5" aria-hidden="true" />}
      />
      <MobileNavItem
        href="/review"
        label="Review"
        active={pathname === "/review"}
        icon={<ClipboardCheck className="size-5" aria-hidden="true" />}
      />
      <MobileNavItem
        href={dashboardId ? `/dashboards/${dashboardId}` : "/"}
        label="Boards"
        active={pathname.startsWith("/dashboards")}
        icon={<BarChart3 className="size-5" aria-hidden="true" />}
      />
      <MobileNavItem
        href={trackerId ? `/trackers/${trackerId}` : "/"}
        label="Trackers"
        active={pathname.startsWith("/trackers")}
        icon={<Radio className="size-5" aria-hidden="true" />}
      />
      <button
        type="button"
        onClick={onOpenData}
        className="flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-[0.68rem] font-medium text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]"
      >
        <Database className="size-5" aria-hidden="true" />
        Data
      </button>
    </nav>
  );
}

function MobileNavItem({
  href,
  label,
  active,
  icon,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[0.68rem] font-medium transition-colors",
        active
          ? "bg-[var(--ink)] text-[var(--paper)]"
          : "text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]",
      )}
    >
      {icon}
      {label}
    </Link>
  );
}
