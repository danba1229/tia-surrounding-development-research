import type { TiaSearchSummary } from "@/lib/types";

type SummaryCardsProps = {
  summary: TiaSearchSummary;
};

const items = [
  ["원자료", "totalRawCount"],
  ["좌표변환", "geocodedCount"],
  ["반경 내", "withinRadiusCount"],
  ["반영", "reflectCount"],
  ["반영검토", "reviewCount"],
  ["참고", "referenceCount"],
  ["제외후보", "excludedCount"]
] as const;

export default function SummaryCards({ summary }: SummaryCardsProps) {
  return (
    <section className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
      {items.map(([label, key]) => (
        <div key={key} className="rounded-md border border-line bg-white px-4 py-3">
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-1 text-xl font-bold text-ink">
            {summary[key].toLocaleString("ko-KR")}
          </p>
        </div>
      ))}
    </section>
  );
}
