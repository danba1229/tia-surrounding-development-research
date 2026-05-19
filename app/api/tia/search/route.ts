import { NextResponse } from "next/server";
import { calculateHaversineDistanceMeters, metersToKilometers } from "@/lib/distance";
import { judgeReflection } from "@/lib/judgeReflection";
import { geocodeAddress } from "@/lib/kakao";
import { fetchTiaProjects } from "@/lib/tiaApi";
import type {
  ApiErrorResponse,
  ProjectTypeFilter,
  TiaProject,
  TiaProjectResult,
  TiaSearchRequest,
  TiaSearchResponse,
  TiaSearchSummary
} from "@/lib/types";

const projectTypeOptions: ProjectTypeFilter[] = ["전체", "건축물", "개발사업"];
const maxCandidateGeocodes = 100;

function toNumberOrNull(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function parseSearchRequest(body: Record<string, unknown>): TiaSearchRequest {
  const radiusMeters = toNumberOrNull(body.radiusMeters) ?? 2000;
  const projectType = projectTypeOptions.includes(body.projectType as ProjectTypeFilter)
    ? (body.projectType as ProjectTypeFilter)
    : "전체";

  return {
    siteName: typeof body.siteName === "string" ? body.siteName.trim() : "",
    siteAddress: typeof body.siteAddress === "string" ? body.siteAddress.trim() : "",
    radiusMeters,
    startYear: toNumberOrNull(body.startYear),
    endYear: toNumberOrNull(body.endYear),
    sido: typeof body.sido === "string" ? body.sido.trim() : "",
    sigungu: typeof body.sigungu === "string" ? body.sigungu.trim() : "",
    projectType
  };
}

function validateRequest(criteria: TiaSearchRequest) {
  if (!criteria.siteAddress) {
    return "사업지 주소를 입력해주세요.";
  }
  if (!Number.isFinite(criteria.radiusMeters) || criteria.radiusMeters <= 0) {
    return "검색반경은 1 이상 숫자로 입력해주세요.";
  }
  if (
    criteria.startYear &&
    criteria.endYear &&
    Number(criteria.startYear) > Number(criteria.endYear)
  ) {
    return "검색시작연도는 검색종료연도보다 클 수 없습니다.";
  }
  return null;
}

function includesLoose(source: string | undefined, target: string | undefined) {
  if (!target) {
    return true;
  }
  return (source ?? "").replace(/\s+/g, "").includes(target.replace(/\s+/g, ""));
}

function filterProjects(projects: TiaProject[], criteria: TiaSearchRequest) {
  return projects.filter((project) => {
    if (criteria.projectType !== "전체" && !includesLoose(project.projectType, criteria.projectType)) {
      return false;
    }

    const searchableText = [
      project.projectName,
      project.location,
      project.projectType,
      project.facilityType,
      project.projectPeriod,
      project.registeredDate
    ]
      .filter(Boolean)
      .join(" ");

    if (criteria.sido && !includesLoose(searchableText, criteria.sido)) {
      return false;
    }
    if (criteria.sigungu && !includesLoose(searchableText, criteria.sigungu)) {
      return false;
    }

    const years = [...searchableText.matchAll(/20\d{2}/g)].map((match) => Number(match[0]));
    if (criteria.startYear && years.length > 0 && Math.max(...years) < criteria.startYear) {
      return false;
    }
    if (criteria.endYear && years.length > 0 && Math.min(...years) > criteria.endYear) {
      return false;
    }

    return true;
  });
}

function buildSummary(totalRawCount: number, results: TiaProjectResult[]): TiaSearchSummary {
  return {
    totalRawCount,
    geocodedCount: results.filter((result) => result.geocodeStatus === "success").length,
    withinRadiusCount: results.filter(
      (result) => result.distanceMeters !== null && result.reflectionStatus !== "제외후보"
    ).length,
    reflectCount: results.filter((result) => result.reflectionStatus === "반영").length,
    reviewCount: results.filter((result) => result.reflectionStatus === "반영검토").length,
    referenceCount: results.filter((result) => result.reflectionStatus === "참고").length,
    excludedCount: results.filter((result) => result.reflectionStatus === "제외후보").length
  };
}

function getErrorStatus(message: string) {
  if (message.includes("인증키")) {
    return 401;
  }
  if (message.includes("좌표 변환 실패")) {
    return 404;
  }
  if (message.includes("환경변수")) {
    return 500;
  }
  return 502;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const criteria = parseSearchRequest(body);
    const validationMessage = validateRequest(criteria);

    if (validationMessage) {
      return NextResponse.json<ApiErrorResponse>({ error: validationMessage }, { status: 400 });
    }

    const siteGeocode = await geocodeAddress(criteria.siteAddress);
    if (!siteGeocode) {
      return NextResponse.json<ApiErrorResponse>(
        { error: "사업지 주소 좌표 변환 실패" },
        { status: 404 }
      );
    }

    const rawProjects = await fetchTiaProjects(criteria);
    const filteredProjects = filterProjects(rawProjects, criteria);
    const projectsForGeocoding = filteredProjects.slice(0, maxCandidateGeocodes);

    const results: TiaProjectResult[] = [];

    for (const project of projectsForGeocoding) {
      let projectGeocode = null;
      let geocodeError = false;

      try {
        projectGeocode = project.location ? await geocodeAddress(project.location) : null;
      } catch {
        geocodeError = true;
      }

      const distanceMeters = projectGeocode
        ? calculateHaversineDistanceMeters(
            siteGeocode.y,
            siteGeocode.x,
            projectGeocode.y,
            projectGeocode.x
          )
        : null;
      const distanceKm = distanceMeters === null ? null : metersToKilometers(distanceMeters);
      const geocodeStatus = projectGeocode && !geocodeError ? "success" : "failed";

      const judged = judgeReflection({
        ...project,
        geocodeStatus,
        distanceMeters,
        radiusMeters: criteria.radiusMeters
      });

      results.push({
        ...project,
        longitude: projectGeocode?.x ?? null,
        latitude: projectGeocode?.y ?? null,
        matchedAddress: projectGeocode?.matchedAddress,
        geocodeStatus,
        distanceMeters,
        distanceKm,
        ...judged
      });
    }

    const sortedResults = results.sort((a, b) => {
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

    const payload: TiaSearchResponse = {
      site: {
        name: criteria.siteName,
        address: criteria.siteAddress,
        longitude: siteGeocode.x,
        latitude: siteGeocode.y,
        matchedAddress: siteGeocode.matchedAddress
      },
      summary: buildSummary(rawProjects.length, sortedResults),
      results: sortedResults
    };

    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "교통영향평가 API 호출 실패";
    const userMessage = message.includes("교통영향평가 API 응답 형식 오류")
      ? "교통영향평가 API 응답 형식 오류"
      : message.includes("인증키")
        ? "공공데이터 인증키 오류"
        : message.includes("카카오")
          ? "카카오 API 호출 실패"
          : message.includes("환경변수")
            ? message
            : "교통영향평가 API 호출 실패";

    return NextResponse.json<ApiErrorResponse>(
      {
        error: userMessage,
        detail: message
      },
      { status: getErrorStatus(message) }
    );
  }
}
