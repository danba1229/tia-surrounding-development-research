import type { TiaProjectResult, TiaSearchResponse } from "./types";

const columns = [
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
];

function getScale(result: TiaProjectResult) {
  return [
    result.siteArea ? `대지 ${result.siteArea}` : "",
    result.grossFloorArea ? `연면적 ${result.grossFloorArea}` : "",
    result.householdCount ? `${result.householdCount}세대` : ""
  ]
    .filter(Boolean)
    .join(" / ");
}

function getDistanceText(result: TiaProjectResult) {
  if (result.distanceKm === null) {
    return "거리계산 불가";
  }
  return `${result.distanceKm.toLocaleString("ko-KR")} km`;
}

function resultToRow(result: TiaProjectResult, index: number) {
  return [
    String(index + 1),
    result.projectName,
    result.location,
    result.projectType,
    result.facilityType ?? "",
    getScale(result),
    result.projectPeriod ?? "",
    result.reviewResult ?? "",
    getDistanceText(result),
    result.reflectionStatus,
    result.reflectionReason,
    result.source
  ];
}

function escapeCsvCell(value: string) {
  const normalized = value.replace(/\r?\n/g, " ");
  return /[",\n]/.test(normalized) ? `"${normalized.replace(/"/g, '""')}"` : normalized;
}

export function resultsToCsv(results: TiaProjectResult[]) {
  const rows = [columns, ...results.map(resultToRow)];
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
}

export function resultsToClipboardText(results: TiaProjectResult[]) {
  const rows = [columns, ...results.map(resultToRow)];
  return rows.map((row) => row.join("\t")).join("\n");
}

export function createChapterDraftWithRadius(response: TiaSearchResponse, radiusMeters: number) {
  const totalCount = response.summary.withinRadiusCount;
  const reflectCount = response.summary.reflectCount;
  const reviewAndReferenceCount = response.summary.reviewCount + response.summary.referenceCount;

  return `사업지 주변 장래 개발계획을 검토한 결과, 검색반경 ${radiusMeters.toLocaleString(
    "ko-KR"
  )}m 이내에서 교통영향평가 관련 사업 ${totalCount.toLocaleString(
    "ko-KR"
  )}건이 확인되었다. 이 중 사업기간, 심의결과 및 위치정보 등을 고려하여 ${reflectCount.toLocaleString(
    "ko-KR"
  )}건은 장래 교통수요 반영 여부를 검토하고, ${reviewAndReferenceCount.toLocaleString(
    "ko-KR"
  )}건은 참고자료로 검토하였다.`;
}
