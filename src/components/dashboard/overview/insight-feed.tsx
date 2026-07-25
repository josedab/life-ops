import type { InsightCandidate } from "@/domain/analytics";

export function InsightFeed({
  candidates,
}: {
  candidates: InsightCandidate[];
}) {
  return (
    <section className="mt-3 grid gap-3 xl:grid-cols-2">
      {Array.from({ length: 2 }, (_, index) => {
        const candidate = candidates[index];
        if (!candidate) {
          return (
            <InsightCard
              key={`empty-${index}`}
              label="Evidence building"
              title="Keep logging before drawing a relationship"
              body="LifeOps waits for enough overlapping observations instead of manufacturing a pattern from sparse data."
              coefficient={null}
            />
          );
        }
        const { primary, secondary, correlation } = candidate;
        return (
          <InsightCard
            key={`${primary.id}-${secondary.id}`}
            label={correlation.lagDays ? "Next-day signal" : "Same-day signal"}
            title={relationshipTitle(
              primary.name,
              secondary.name,
              correlation.coefficient,
            )}
            body={correlationBody(
              correlation.coefficient,
              correlation.sampleSize,
              `${primary.name.toLowerCase()} and ${secondary.name.toLowerCase()}`,
              correlation.confidenceInterval,
              correlation.lagDays,
            )}
            coefficient={correlation.coefficient}
          />
        );
      })}
    </section>
  );
}

function InsightCard({
  label,
  title,
  body,
  coefficient,
}: {
  label: string;
  title: string;
  body: string;
  coefficient: number | null;
}) {
  return (
    <article className="panel relative overflow-hidden p-6">
      <div className="absolute -right-10 -top-10 size-36 rounded-full bg-[var(--accent-soft)] blur-3xl" />
      <div className="relative">
        <div className="flex items-center justify-between gap-4">
          <p className="eyebrow">{label}</p>
          {coefficient !== null ? (
            <span className="rounded-full border border-[var(--line)] bg-[var(--paper-raised)] px-2.5 py-1 font-mono text-xs text-[var(--ink-muted)]">
              r {coefficient >= 0 ? "+" : ""}
              {coefficient.toFixed(2)}
            </span>
          ) : null}
        </div>
        <h2 className="mt-5 max-w-xl font-display text-3xl leading-tight text-[var(--ink)]">
          {title}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--ink-muted)]">
          {body}
        </p>
      </div>
    </article>
  );
}

function relationshipTitle(
  primaryName: string,
  secondaryName: string,
  coefficient: number | null,
): string {
  if (coefficient === null) {
    return `${primaryName} and ${secondaryName.toLowerCase()} need more evidence`;
  }
  if (Math.abs(coefficient) < 0.25) {
    return `${primaryName} and ${secondaryName.toLowerCase()} are not strongly related yet`;
  }
  return coefficient > 0
    ? `${primaryName} and ${secondaryName.toLowerCase()} move together`
    : `${primaryName} and ${secondaryName.toLowerCase()} move in opposite directions`;
}

function correlationBody(
  coefficient: number | null,
  sampleSize: number,
  label: string,
  confidenceInterval: [number, number] | null,
  lagDays: number,
): string {
  if (coefficient === null) {
    const remaining = Math.max(0, 14 - sampleSize);
    return `There are ${sampleSize} paired days for ${label}. ${
      remaining
        ? `${remaining} more are needed before LifeOps will show a coefficient.`
        : "The series is too constant to estimate a relationship."
    }`;
  }
  const strength =
    Math.abs(coefficient) >= 0.6
      ? "strong"
      : Math.abs(coefficient) >= 0.35
        ? "moderate"
        : "light";
  const interval = confidenceInterval
    ? ` The 95% interval is ${confidenceInterval[0].toFixed(2)} to ${confidenceInterval[1].toFixed(2)}.`
    : "";
  const lag = lagDays ? ` The stronger pairing uses a ${lagDays}-day lag.` : "";
  return `Across ${sampleSize} paired days, the relationship is ${strength}.${interval}${lag} This is a prompt for reflection—not proof of causation.`;
}
