"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReflectionStatus, TiaProjectResult } from "@/lib/types";

type ResultTableProps = {
  results: TiaProjectResult[];
  onVisibleResultsChange?: (results: TiaProjectResult[]) => void;
};

const statusOptions: ReflectionStatus[] = ["반영", "반영검토", "참고", "제외후보"];

function getScale(result: TiaProjectResult) {
  const values = [
    result.siteArea ? `대지 ${result.siteArea}` : "",
    result.grossFloorArea ? `연면적 ${result.grossFloorArea}` : "",
    result.householdCount ? `${result.householdCount}세대` : ""
  ].filter(Boolean);

  return values.length > 0 ? values.join(" / ") : "-";
}

function getDistanceText(result: TiaProjectResult) {
  if (result.distanceKm === null) {
    return "계산 불가";
  }
  return `${result.distanceKm.toLocaleString("ko-KR")} km`;
}

function getStatusClass(status: ReflectionStatus) {
  if (status === "반영") {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }
  if (status === "반영검토") {
    return "bg-sky-50 text-sky-700 ring-sky-200";
  }
  if (status === "참고") {
    return "bg-amber-50 text-amber-700 ring-amber-200";
  }
  return "bg-slate-100 text-slate-600 ring-slate-200";
}

export default function ResultTable({ results, onVisibleResultsChange }: ResultTableProps) {
  const [activeStatuses, setActiveStatuses] = useState<ReflectionStatus[]>([
    "반영",
    "반영검토",
    "참고"
  ]);
  const [includeFailedGeocode, setIncludeFailedGeocode] = useState(false);

  const visibleResults = useMemo(() => {
    const filtered = results.filter((result) => {
      if (!activeStatuses.includes(result.reflectionStatus)) {
        return false;
      }
      if (!includeFailedGeocode && result.geocodeStatus === "failed") {
        return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (a.distanceMeters === null && b.distanceMeters === null) {
        return 0;
      }
      if (a.distanceMeters === null) {
        return 1;
      }
      if (b.distanceMeters === null) {
        return -1;
      }
      return a.distanceMeters - b.distanceMeters;
    });
  }, [activeStatuses, includeFailedGeocode, results]);

  useEffect(() => {
    onVisibleResultsChange?.(visibleResults);
  }, [onVisibleResultsChange, visibleResults]);

  function toggleStatus(status: ReflectionStatus) {
    setActiveStatuses((current) =>
      current.includes(status)
        ? current.filter((item) => item !== status)
        : [...current, status]
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-md border border-line bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {statusOptions.map((status) => (
            <label
              key={status}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold text-slate-700"
            >
              <input
                checked={activeStatuses.includes(status)}
                className="h-4 w-4"
                type="checkbox"
                onChange={() => toggleStatus(status)}
              />
              {status}
            </label>
          ))}
        </div>
        <label className="inline-flex h-9 items-center gap-2 text-sm font-semibold text-slate-700">
          <input
            checked={includeFailedGeocode}
            className="h-4 w-4"
            type="checkbox"
            onChange={(event) => setIncludeFailedGeocode(event.target.checked)}
          />
          좌표변환 실패 포함 보기
        </label>
      </div>

      <div className="overflow-x-auto rounded-md border border-line bg-white">
        <table className="min-w-[1280px] w-full text-left text-sm">
          <thead className="bg-slate-100 text-xs font-bold text-slate-600">
            <tr>
              {[
                "번호",
                "사업명",
                "위치",
                "사업구분",
                "용도/시설",
                "규모",
                "사업기간",
                "심의결과",
                "사업지와 거리",
                "반영여부",
                "반영사유",
                "출처"
              ].map((column) => (
                <th key={column} className="border-b border-line px-3 py-3">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleResults.length === 0 ? (
              <tr>
                <td className="px-3 py-8 text-center text-slate-500" colSpan={12}>
                  검색 결과 없음
                </td>
              </tr>
            ) : (
              visibleResults.map((result, index) => (
                <tr key={result.id} className="align-top hover:bg-paper">
                  <td className="border-b border-line px-3 py-3 text-slate-500">{index + 1}</td>
                  <td className="border-b border-line px-3 py-3 font-semibold text-ink">
                    {result.projectName}
                  </td>
                  <td className="border-b border-line px-3 py-3 text-slate-700">
                    <div>{result.location || "-"}</div>
                    {result.geocodeStatus === "failed" ? (
                      <div className="mt-1 text-xs font-semibold text-rose-600">
                        후보사업 좌표 변환 실패
                      </div>
                    ) : null}
                  </td>
                  <td className="border-b border-line px-3 py-3">{result.projectType}</td>
                  <td className="border-b border-line px-3 py-3">{result.facilityType ?? "-"}</td>
                  <td className="border-b border-line px-3 py-3">{getScale(result)}</td>
                  <td className="border-b border-line px-3 py-3">
                    {result.projectPeriod ?? "-"}
                  </td>
                  <td className="border-b border-line px-3 py-3">{result.reviewResult ?? "-"}</td>
                  <td className="border-b border-line px-3 py-3 font-semibold">
                    {getDistanceText(result)}
                  </td>
                  <td className="border-b border-line px-3 py-3">
                    <span
                      className={`inline-flex rounded-md px-2 py-1 text-xs font-bold ring-1 ${getStatusClass(
                        result.reflectionStatus
                      )}`}
                    >
                      {result.reflectionStatus}
                    </span>
                  </td>
                  <td className="border-b border-line px-3 py-3 text-slate-700">
                    {result.reflectionReason}
                    <div className="mt-1 text-xs text-slate-500">자동판정</div>
                  </td>
                  <td className="border-b border-line px-3 py-3">{result.source}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
