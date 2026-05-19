import type { ProjectTypeFilter, TiaProject, TiaSearchRequest } from "./types";

// TODO: 지자체 고시공고 검색은 1차 버전에 포함하지 않는다.
// TODO: 토지이음, 건축인허가, 정비사업 데이터 연계는 후속 버전에서 별도 adapter로 추가한다.

type PlainRecord = Record<string, unknown>;

const likelyListKeys = ["item", "items", "data", "list", "row", "rows", "content"];

function asRecord(value: unknown): PlainRecord | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as PlainRecord) : null;
}

function getNestedRecordValue(record: PlainRecord, key: string) {
  const exactKey = Object.keys(record).find((recordKey) => recordKey.toLowerCase() === key.toLowerCase());
  return exactKey ? record[exactKey] : undefined;
}

function getFirstString(record: PlainRecord, keys: string[]) {
  for (const key of keys) {
    const value = getNestedRecordValue(record, key);
    if (value !== undefined && value !== null && String(value).trim()) {
      return String(value).trim();
    }
  }
  return "";
}

function collectCandidateArrays(value: unknown, depth = 0): unknown[][] {
  if (depth > 8) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.every((item) => asRecord(item)) ? [value] : value.flatMap((item) => collectCandidateArrays(item, depth + 1));
  }

  const record = asRecord(value);
  if (!record) {
    return [];
  }

  const directArrays = Object.entries(record)
    .filter(([key, nestedValue]) => likelyListKeys.includes(key.toLowerCase()) && Array.isArray(nestedValue))
    .map(([, nestedValue]) => nestedValue as unknown[]);

  const nestedArrays = Object.values(record).flatMap((nestedValue) => collectCandidateArrays(nestedValue, depth + 1));
  return [...directArrays, ...nestedArrays];
}

function extractItems(payload: unknown): PlainRecord[] {
  const arrays = collectCandidateArrays(payload);
  const bestArray = arrays
    .filter((array) => array.length > 0)
    .sort((a, b) => b.length - a.length)[0];

  if (!bestArray) {
    const record = asRecord(payload);
    return record ? [record] : [];
  }

  return bestArray.map(asRecord).filter((record): record is PlainRecord => Boolean(record));
}

function mapProjectType(value: string, filter: ProjectTypeFilter) {
  if (filter !== "전체") {
    return value || filter;
  }
  return value || "미분류";
}

export function normalizeTiaProjects(payload: unknown, projectTypeFilter: ProjectTypeFilter): TiaProject[] {
  const items = extractItems(payload);
  const projects: TiaProject[] = [];

  items.forEach((item, index) => {
      const projectName = getFirstString(item, [
        "projectName",
        "bizNm",
        "bsnsNm",
        "prjNm",
        "svcNm",
        "사업명",
        "사업명칭"
      ]);
      const location = getFirstString(item, [
        "location",
        "addr",
        "address",
        "roadAddr",
        "jibunAddr",
        "lc",
        "위치",
        "주소",
        "소재지"
      ]);
      const sourceProjectType = getFirstString(item, [
        "projectType",
        "bizType",
        "bsnsSe",
        "사업구분",
        "사업유형",
        "구분"
      ]);

      if (!projectName && !location) {
        return;
      }

      projects.push({
        id:
          getFirstString(item, ["id", "seq", "sn", "mgmtNo", "관리번호", "일련번호"]) ||
          `${projectName || "tia"}-${location || "unknown"}-${index}`,
        projectName: projectName || "사업명 미상",
        location: location || "",
        projectType: mapProjectType(sourceProjectType, projectTypeFilter),
        facilityType: getFirstString(item, ["facilityType", "facType", "use", "용도", "시설", "시설용도"]) || undefined,
        projectPeriod:
          getFirstString(item, ["projectPeriod", "period", "bizPeriod", "사업기간", "기간"]) || undefined,
        siteArea: getFirstString(item, ["siteArea", "landArea", "대지면적", "부지면적", "면적"]) || undefined,
        grossFloorArea:
          getFirstString(item, ["grossFloorArea", "totalFloorArea", "연면적", "건축연면적"]) || undefined,
        householdCount:
          getFirstString(item, ["householdCount", "households", "세대수", "가구수"]) || undefined,
        developer: getFirstString(item, ["developer", "owner", "시행자", "사업시행자", "건축주"]) || undefined,
        reviewResult:
          getFirstString(item, ["reviewResult", "result", "deliberationResult", "심의결과", "검토결과"]) || undefined,
        registeredDate:
          getFirstString(item, ["registeredDate", "regDate", "등록일", "접수일", "심의일"]) || undefined,
        source: "TIA_API" as const,
        raw: item
      });
    });

  return projects;
}

function buildTiaApiParams(criteria: TiaSearchRequest) {
  const serviceKey = process.env.DATA_GO_KR_SERVICE_KEY;
  if (!serviceKey) {
    throw new Error("DATA_GO_KR_SERVICE_KEY 환경변수가 설정되지 않았습니다.");
  }

  const params = new URLSearchParams();
  params.set("serviceKey", serviceKey);
  params.set("pageNo", "1");
  params.set("numOfRows", "100");
  params.set("type", "json");

  if (criteria.sido) {
    params.set("sido", criteria.sido);
  }
  if (criteria.sigungu) {
    params.set("sigungu", criteria.sigungu);
  }
  if (criteria.startYear) {
    params.set("startYear", String(criteria.startYear));
  }
  if (criteria.endYear) {
    params.set("endYear", String(criteria.endYear));
  }
  if (criteria.projectType !== "전체") {
    params.set("projectType", criteria.projectType);
  }

  // TODO: 활용신청 후 제공되는 Swagger/활용가이드의 실제 요청변수명으로 위 파라미터명을 수정한다.
  return params;
}

function buildTiaApiUrl(criteria: TiaSearchRequest) {
  const baseUrl = process.env.TIA_API_BASE_URL;
  const operationPath = process.env.TIA_API_OPERATION_PATH;

  if (!baseUrl || !operationPath) {
    throw new Error("TIA_API_BASE_URL 또는 TIA_API_OPERATION_PATH 환경변수가 설정되지 않았습니다.");
  }

  const url = new URL(operationPath, baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  url.search = buildTiaApiParams(criteria).toString();
  return url;
}

function looksLikeAuthError(text: string) {
  return /SERVICE_KEY|SERVICEKEY|인증키|활용신청|등록되지 않은|INVALID|UNAUTHORIZED/i.test(text);
}

export async function fetchTiaProjects(criteria: TiaSearchRequest): Promise<TiaProject[]> {
  const url = buildTiaApiUrl(criteria);
  const response = await fetch(url, {
    cache: "no-store"
  });
  const text = await response.text();

  if (!response.ok) {
    if (looksLikeAuthError(text)) {
      throw new Error("공공데이터 인증키 오류");
    }
    throw new Error(`교통영향평가 API 호출 실패: ${response.status}`);
  }

  if (looksLikeAuthError(text)) {
    throw new Error("공공데이터 인증키 오류");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("교통영향평가 API 응답 형식 오류: JSON 응답이 아닙니다.");
  }

  if (process.env.NODE_ENV !== "production") {
    console.debug("[TIA_API_RAW_RESPONSE]", payload);
  }

  return normalizeTiaProjects(payload, criteria.projectType);
}
