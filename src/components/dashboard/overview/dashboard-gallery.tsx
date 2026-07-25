import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { SectionHeading } from "@/components/dashboard/overview/section-heading";
import type { Dashboard } from "@/domain";
import { cn } from "@/lib/utils";

export function DashboardGallery({
  dashboards,
  action,
}: {
  dashboards: Dashboard[];
  action: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <SectionHeading eyebrow="Saved lenses" title="Dashboards" action={action} />
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {dashboards.map((dashboard) => (
          <Link
            key={dashboard.id}
            href={`/dashboards/${dashboard.id}`}
            className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--paper)] transition-[transform,border-color,box-shadow] hover:-translate-y-1 hover:border-[var(--ink-muted)] hover:shadow-[0_18px_45px_rgba(16,20,19,0.09)]"
          >
            <div
              className="grid h-44 grid-cols-6 grid-rows-4 gap-2 p-4"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, ${dashboard.accent} 13%, var(--paper-raised)), var(--paper))`,
              }}
            >
              {dashboard.widgets.slice(0, 7).map((widget, index) => (
                <span
                  key={widget.id}
                  className={cn(
                    "rounded-lg border border-[color-mix(in_srgb,var(--ink)_11%,transparent)] bg-[color-mix(in_srgb,var(--paper)_82%,transparent)]",
                    index === 0 && "col-span-2",
                    index === 1 && "col-span-2",
                    index === 2 && "col-span-2",
                    index === 3 && "col-span-4 row-span-2",
                    index === 4 && "col-span-2 row-span-2",
                    index > 4 && "col-span-3",
                  )}
                />
              ))}
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-[var(--line)] p-5">
              <div>
                <p className="text-base font-semibold text-[var(--ink)]">
                  {dashboard.title}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-faint)]">
                  {dashboard.widgets.length} widgets · {dashboard.category}
                </p>
              </div>
              <ArrowRight
                className="size-5 text-[var(--ink-faint)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--ink)]"
                aria-hidden="true"
              />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
