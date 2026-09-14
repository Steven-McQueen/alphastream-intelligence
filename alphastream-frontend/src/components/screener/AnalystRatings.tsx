import { useState, useEffect, useMemo, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { API_BASE_URL } from "@/config/api";

interface AnalystRatingsProps {
  ticker: string;
  currentPrice?: number;
}

interface GradesConsensus {
  buy?: number;
  strongBuy?: number;
  hold?: number;
  sell?: number;
  strongSell?: number;
  consensus?: string;
}

interface PriceTarget {
  targetHigh?: number;
  targetLow?: number;
  targetConsensus?: number;
  targetMedian?: number;
  numberOfAnalysts?: number;
}

interface RatingHistorical {
  date: string;
  rating: string;
  overallScore: number;
  ratingRecommendation?: string;
}

interface AnalystGrade {
  date: string;
  gradingCompany: string;
  previousGrade?: string;
  newGrade: string;
  action: string;
}

interface RatingsData {
  symbol: string;
  consensusRating: string;
  consensusScore: number;
  ratingsHistorical: RatingHistorical[];
  gradesConsensus: GradesConsensus;
  priceTarget: PriceTarget;
  priceTargetSummary: Record<string, unknown>;
  recentGrades: AnalystGrade[];
}

const DISTRIBUTION_ROWS: { name: string; key: keyof GradesConsensus }[] = [
  { name: "Strong Buy", key: "strongBuy" },
  { name: "Buy", key: "buy" },
  { name: "Hold", key: "hold" },
  { name: "Sell", key: "sell" },
  { name: "Strong Sell", key: "strongSell" },
];

function formatMoney(v?: number | null): string {
  if (v == null || Number.isNaN(v)) return "—";
  return `$${v.toFixed(2)}`;
}

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatAction(action: string): string {
  if (!action) return "—";
  return action.replace(/_/g, " ").trim();
}

function SectionLabel({
  children,
  extra,
}: {
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 first:border-t-0">
      <span className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {children}
      </span>
      {extra ? <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">{extra}</span> : null}
    </div>
  );
}

function MetricRow({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-border/40 px-4 py-2.5 last:border-b-0 hover:bg-muted/40">
      <span className="text-sm text-soft">{label}</span>
      <span className={cn("text-sm font-mono tabular-nums text-soft", valueClassName)}>{value}</span>
    </div>
  );
}

export function AnalystRatings({ ticker, currentPrice }: AnalystRatingsProps) {
  const [data, setData] = useState<RatingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllGrades, setShowAllGrades] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API_BASE_URL}/api/stock/${ticker}/analyst/ratings`);
        if (!res.ok) throw new Error("Failed to fetch analyst ratings");
        const result = await res.json();
        setData(result);
      } catch (err) {
        console.error("Error fetching analyst ratings:", err);
        setError("Failed to load analyst ratings");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [ticker]);

  const distributionRows = useMemo(() => {
    if (!data?.gradesConsensus) return [];
    const gc = data.gradesConsensus;
    return DISTRIBUTION_ROWS.map(({ name, key }) => ({
      name,
      value: Number(gc[key] ?? 0) || 0,
    }));
  }, [data]);

  const totalAnalysts = useMemo(
    () => distributionRows.reduce((sum, d) => sum + d.value, 0),
    [distributionRows]
  );

  const priceTargetData = useMemo(() => {
    if (!data?.priceTarget) return null;
    const pt = data.priceTarget;
    const target = pt.targetConsensus || pt.targetMedian;
    if (!target && pt.targetHigh == null && pt.targetLow == null) return null;

    const current = currentPrice ?? null;
    const upside = current != null && target ? ((target - current) / current) * 100 : null;
    return {
      current,
      target: target ?? null,
      high: pt.targetHigh ?? null,
      low: pt.targetLow ?? null,
      upside,
      analysts: pt.numberOfAnalysts,
    };
  }, [data, currentPrice]);

  const displayedGrades = useMemo(() => {
    if (!data?.recentGrades) return [];
    return showAllGrades ? data.recentGrades : data.recentGrades.slice(0, 5);
  }, [data, showAllGrades]);

  const ratingHistory = useMemo(() => {
    if (!data?.ratingsHistorical?.length) return [];
    return [...data.ratingsHistorical]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }, [data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-border bg-card px-4 py-10">
        <Loader2 className="h-4 w-4 animate-spin text-dim" />
        <span className="ml-2 text-sm text-muted-foreground">Loading analyst ratings...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-border bg-card px-4 py-10 text-sm text-dim">
        <p>{error || `No analyst data available for ${ticker}`}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <SectionLabel extra={totalAnalysts > 0 ? `${totalAnalysts} analysts` : undefined}>
        Analyst Consensus
      </SectionLabel>
      <MetricRow label="Rating" value={data.consensusRating || "—"} />
      <MetricRow
        label="Score"
        value={
          data.consensusScore != null && !Number.isNaN(data.consensusScore)
            ? `${data.consensusScore.toFixed(1)} / 5`
            : "—"
        }
      />

      <SectionLabel>Rating Distribution</SectionLabel>
      {totalAnalysts === 0 ? (
        <div className="px-4 py-2.5 text-sm text-dim">No distribution available</div>
      ) : (
        distributionRows.map(({ name, value }) => {
          const pct = totalAnalysts > 0 ? (value / totalAnalysts) * 100 : 0;
          return (
            <div
              key={name}
              className="flex items-center gap-3 border-b border-border/40 px-4 py-2 last:border-b-0 hover:bg-muted/40"
            >
              <span className="w-[5.75rem] shrink-0 text-sm text-soft">{name}</span>
              <div className="h-1 flex-1 bg-muted">
                <div className="h-full bg-muted-foreground/50" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-8 shrink-0 text-right text-sm font-mono tabular-nums text-soft">
                {value}
              </span>
            </div>
          );
        })
      )}

      {priceTargetData && (
        <>
          <SectionLabel>Price Target</SectionLabel>
          <MetricRow label="Current Price" value={formatMoney(priceTargetData.current)} />
          <MetricRow label="Target Price" value={formatMoney(priceTargetData.target)} />
          <MetricRow
            label="Upside / Downside"
            value={
              priceTargetData.upside == null
                ? "—"
                : `${priceTargetData.upside >= 0 ? "+" : ""}${priceTargetData.upside.toFixed(1)}%`
            }
            valueClassName={
              priceTargetData.upside == null
                ? undefined
                : priceTargetData.upside >= 0
                  ? "text-positive"
                  : "text-negative"
            }
          />
          <MetricRow
            label="Analysts"
            value={priceTargetData.analysts != null ? String(priceTargetData.analysts) : "—"}
          />
          <MetricRow
            label="Range"
            value={
              priceTargetData.low != null || priceTargetData.high != null
                ? `${formatMoney(priceTargetData.low)} – ${formatMoney(priceTargetData.high)}`
                : "—"
            }
          />
        </>
      )}

      {displayedGrades.length > 0 && (
        <>
          <SectionLabel extra={`${data.recentGrades.length} total`}>Recent Analyst Actions</SectionLabel>
          <div className="flex items-center gap-2 border-b border-border px-4 py-2">
            <span className="w-14 shrink-0 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Date
            </span>
            <span className="min-w-0 flex-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Firm
            </span>
            <span className="w-[4.5rem] shrink-0 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Action
            </span>
            <span className="min-w-[5.5rem] text-right text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Rating
            </span>
          </div>
          {displayedGrades.map((grade, idx) => {
            const action = formatAction(grade.action);
            const actionLower = action.toLowerCase();
            const actionTone = actionLower.includes("upgrade")
              ? "text-positive"
              : actionLower.includes("downgrade")
                ? "text-negative"
                : "text-soft";
            const ratingText =
              grade.previousGrade && grade.previousGrade !== grade.newGrade
                ? `${grade.previousGrade} → ${grade.newGrade}`
                : grade.newGrade || "—";

            return (
              <div
                key={`${grade.date}-${grade.gradingCompany}-${idx}`}
                className="flex items-center gap-2 border-b border-border/40 px-4 py-2 last:border-b-0 hover:bg-muted/40"
              >
                <span className="w-14 shrink-0 text-xs text-dim">{formatRelativeDate(grade.date)}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-soft">{grade.gradingCompany}</span>
                <span className={cn("w-[4.5rem] shrink-0 truncate text-xs capitalize", actionTone)}>
                  {action}
                </span>
                <span className="min-w-[5.5rem] truncate text-right text-xs text-soft">{ratingText}</span>
              </div>
            );
          })}
          {data.recentGrades.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllGrades(!showAllGrades)}
              className="w-full border-t border-border px-4 py-2 text-center text-xs text-muted-foreground hover:bg-muted/40 hover:text-foreground"
            >
              {showAllGrades ? "Show less" : `Show all (${data.recentGrades.length})`}
            </button>
          )}
        </>
      )}

      {ratingHistory.length > 0 && (
        <>
          <SectionLabel>Rating Score History</SectionLabel>
          <div className="flex items-center gap-2 border-b border-border px-4 py-2">
            <span className="min-w-0 flex-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Date
            </span>
            <span className="w-12 shrink-0 text-right text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Score
            </span>
            <span className="w-24 shrink-0 text-right text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Rating
            </span>
          </div>
          {ratingHistory.map((row) => (
            <div
              key={row.date}
              className="flex items-center gap-2 border-b border-border/40 px-4 py-2 last:border-b-0 hover:bg-muted/40"
            >
              <span className="min-w-0 flex-1 text-sm text-soft">
                {new Date(row.date).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <span className="w-12 shrink-0 text-right text-sm font-mono tabular-nums text-soft">
                {row.overallScore != null ? row.overallScore.toFixed(1) : "—"}
              </span>
              <span className="w-24 shrink-0 truncate text-right text-xs text-soft">
                {row.ratingRecommendation || row.rating || "—"}
              </span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
