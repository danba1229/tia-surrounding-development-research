"use client";

import { FormEvent, useCallback, useState } from "react";
import CopyButtons from "@/components/CopyButtons";
import ResultTable from "@/components/ResultTable";
import SummaryCards from "@/components/SummaryCards";
import type { ProjectTypeFilter, TiaProjectResult, TiaSearchResponse } from "@/lib/types";

type SearchFormProps = {
  embed?: boolean;
};

type FormState = {
  siteName: string;
  siteAddress: string;
  radiusMeters: string;
  startYear: string;
  endYear: string;
  sido: string;
  sigungu: string;
  projectType: ProjectTypeFilter;
};

const initialFormState: FormState = {
  siteName: "",
  siteAddress: "",
  radiusMeters: "2000",
  startYear: "2021",
  endYear: "2026",
  sido: "",
  sigungu: "",
  projectType: "전체"
};

const projectTypeOptions: ProjectTypeFilter[] = ["전체", "건축물", "개발사업"];

function toNumber(value: string) {
  const trimmed = value.trim();
  return trimmed ? Number(trimmed) : null;
}

export default function SearchForm({ embed = false }: SearchFormProps) {
  const [form, setForm] = useState<FormState>(initialFormState);
  const [response, setResponse] = useState<TiaSearchResponse | null>(null);
  const [visibleResults, setVisibleResults] = useState<TiaProjectResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const radiusMeters = Math.max(1, toNumber(form.radiusMeters) ?? 2000);

  function updateField<Key extends keyof FormState>(key: Key, value: FormState[Key]) {
    setForm((current) => ({
      ...current,
      [key]: value
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage("");
    setResponse(null);
    setVisibleResults([]);

    try {
      const apiResponse = await fetch("/api/tia/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          siteName: form.siteName,
          siteAddress: form.siteAddress,
          radiusMeters,
          startYear: toNumber(form.startYear),
          endYear: toNumber(form.endYear),
          sido: form.sido,
          sigungu: form.sigungu,
          projectType: form.projectType
        })
      });

      const payload = await apiResponse.json();
      if (!apiResponse.ok) {
        throw new Error(payload?.error ?? "교통영향평가 API 호출 실패");
      }

      setResponse(payload as TiaSearchResponse);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "교통영향평가 API 호출 실패");
    } finally {
      setIsLoading(false);
    }
  }

  const handleVisibleResultsChange = useCallback((results: TiaProjectResult[]) => {
    setVisibleResults(results);
  }, []);

  return (
    <div className={embed ? "mx-auto max-w-7xl px-3 py-4" : "mx-auto max-w-7xl px-5 py-6 sm:px-6"}>
      <form className="rounded-md border border-line bg-white p-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 lg:grid-cols-12">
          <label className="flex flex-col gap-1 lg:col-span-3">
            <span className="text-sm font-semibold text-slate-700">사업지명</span>
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none focus:border-sky-500"
              placeholder="예: 송파 복합개발"
              value={form.siteName}
              onChange={(event) => updateField("siteName", event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-5">
            <span className="text-sm font-semibold text-slate-700">사업지 주소</span>
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none focus:border-sky-500"
              placeholder="서울특별시 ..."
              required
              value={form.siteAddress}
              onChange={(event) => updateField("siteAddress", event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-2">
            <span className="text-sm font-semibold text-slate-700">검색반경 m</span>
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none focus:border-sky-500"
              min={1}
              type="number"
              value={form.radiusMeters}
              onChange={(event) => updateField("radiusMeters", event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-1">
            <span className="text-sm font-semibold text-slate-700">시작연도</span>
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none focus:border-sky-500"
              type="number"
              value={form.startYear}
              onChange={(event) => updateField("startYear", event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-1">
            <span className="text-sm font-semibold text-slate-700">종료연도</span>
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none focus:border-sky-500"
              type="number"
              value={form.endYear}
              onChange={(event) => updateField("endYear", event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-3">
            <span className="text-sm font-semibold text-slate-700">시도</span>
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none focus:border-sky-500"
              placeholder="서울특별시"
              value={form.sido}
              onChange={(event) => updateField("sido", event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-3">
            <span className="text-sm font-semibold text-slate-700">시군구</span>
            <input
              className="h-10 rounded-md border border-line px-3 text-sm outline-none focus:border-sky-500"
              placeholder="송파구"
              value={form.sigungu}
              onChange={(event) => updateField("sigungu", event.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1 lg:col-span-3">
            <span className="text-sm font-semibold text-slate-700">사업유형</span>
            <select
              className="h-10 rounded-md border border-line bg-white px-3 text-sm outline-none focus:border-sky-500"
              value={form.projectType}
              onChange={(event) => updateField("projectType", event.target.value as ProjectTypeFilter)}
            >
              {projectTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end lg:col-span-3">
            <button
              className="h-10 w-full rounded-md bg-sky-700 px-4 text-sm font-bold text-white hover:bg-sky-800"
              disabled={isLoading}
              type="submit"
            >
              {isLoading ? "검색 중" : "검색"}
            </button>
          </div>
        </div>
      </form>

      {errorMessage ? (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {errorMessage}
        </div>
      ) : null}

      {response ? (
        <div className="mt-5 flex flex-col gap-4">
          {!embed ? (
            <div className="rounded-md border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
              사업지 좌표: {response.site.latitude}, {response.site.longitude} · 매칭 주소:{" "}
              {response.site.matchedAddress}
            </div>
          ) : null}
          <SummaryCards summary={response.summary} />
          <CopyButtons
            radiusMeters={radiusMeters}
            response={response}
            visibleResults={visibleResults}
          />
          <ResultTable
            results={response.results}
            onVisibleResultsChange={handleVisibleResultsChange}
          />
        </div>
      ) : null}
    </div>
  );
}
