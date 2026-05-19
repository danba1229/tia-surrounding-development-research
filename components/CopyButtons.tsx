"use client";

import { createChapterDraftWithRadius, resultsToClipboardText, resultsToCsv } from "@/lib/csv";
import type { TiaProjectResult, TiaSearchResponse } from "@/lib/types";

type CopyButtonsProps = {
  response: TiaSearchResponse;
  visibleResults: TiaProjectResult[];
  radiusMeters: number;
};

async function copyText(text: string) {
  await navigator.clipboard.writeText(text);
}

function downloadCsv(csvText: string) {
  const blob = new Blob([`\ufeff${csvText}`], {
    type: "text/csv;charset=utf-8"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "tia-surrounding-development-results.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export default function CopyButtons({ response, visibleResults, radiusMeters }: CopyButtonsProps) {
  const disabled = visibleResults.length === 0;

  return (
    <div className="flex flex-wrap gap-2">
      <button
        className="h-10 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-slate-700"
        disabled={disabled}
        type="button"
        onClick={() => copyText(resultsToClipboardText(visibleResults))}
      >
        표 복사
      </button>
      <button
        className="h-10 rounded-md border border-line bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        disabled={disabled}
        type="button"
        onClick={() => downloadCsv(resultsToCsv(visibleResults))}
      >
        CSV 다운로드
      </button>
      <button
        className="h-10 rounded-md border border-sky-200 bg-sky-50 px-4 text-sm font-semibold text-sky-800 hover:bg-sky-100"
        type="button"
        onClick={() => copyText(createChapterDraftWithRadius(response, radiusMeters))}
      >
        2장 문장 초안 복사
      </button>
    </div>
  );
}
