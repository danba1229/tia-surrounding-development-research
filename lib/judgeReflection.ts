import type { ReflectionStatus, TiaProject, TiaProjectResult } from "./types";

type JudgeInput = Pick<
  TiaProjectResult,
  "geocodeStatus" | "distanceMeters" | "reviewResult" | "projectPeriod"
> &
  TiaProject & {
    radiusMeters: number;
  };

const reflectKeywords = [
  "공사중",
  "착공",
  "사업승인",
  "실시계획인가",
  "건축허가",
  "준공예정",
  "준공 예정"
];

const reviewKeywords = [
  "교통영향평가 심의완료",
  "심의완료",
  "심의",
  "지구단위계획",
  "정비구역"
];

const referenceKeywords = ["계획수립", "검토", "구상", "불명확"];
const completedKeywords = ["준공완료", "준공 완료", "사용승인", "운영중", "운영 중"];

function includesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => text.includes(keyword));
}

function getComparableText(project: TiaProject) {
  return [
    project.projectName,
    project.location,
    project.projectType,
    project.facilityType,
    project.projectPeriod,
    project.developer,
    project.reviewResult,
    project.registeredDate
  ]
    .filter(Boolean)
    .join(" ");
}

function findCompletionYear(text: string) {
  const matches = [...text.matchAll(/(20\d{2})\s*년?\s*(?:준공|완료)/g)];
  const years = matches.map((match) => Number(match[1])).filter(Number.isFinite);
  return years.length > 0 ? Math.min(...years) : null;
}

export function judgeReflection(input: JudgeInput): {
  reflectionStatus: ReflectionStatus;
  reflectionReason: string;
} {
  if (input.geocodeStatus === "failed") {
    return {
      reflectionStatus: "제외후보",
      reflectionReason: "위치 좌표화 실패로 거리계산이 불가합니다."
    };
  }

  if (input.distanceMeters !== null && input.distanceMeters > input.radiusMeters) {
    return {
      reflectionStatus: "제외후보",
      reflectionReason: `검색반경 ${input.radiusMeters.toLocaleString("ko-KR")}m를 초과합니다.`
    };
  }

  const comparableText = getComparableText(input);

  if (includesAny(comparableText, completedKeywords)) {
    return {
      reflectionStatus: "제외후보",
      reflectionReason: "준공 완료 또는 운영 중으로 보이는 표현이 확인되었습니다."
    };
  }

  if (includesAny(comparableText, reflectKeywords)) {
    return {
      reflectionStatus: "반영",
      reflectionReason: "공사중, 착공, 인허가 등 반영 우선 검토 키워드가 확인되었습니다."
    };
  }

  const completionYear = findCompletionYear(comparableText);
  if (completionYear !== null) {
    return {
      reflectionStatus: "반영",
      reflectionReason: `${completionYear}년 준공 예정으로 추정 가능한 표현이 확인되었습니다.`
    };
  }

  if (includesAny(comparableText, reviewKeywords)) {
    return {
      reflectionStatus: "반영검토",
      reflectionReason: "심의완료, 지구단위계획, 정비구역 등 검토 대상 키워드가 확인되었습니다."
    };
  }

  if (input.projectPeriod) {
    return {
      reflectionStatus: "반영검토",
      reflectionReason: "사업기간은 있으나 추진단계가 명확하지 않아 검토 대상으로 분류했습니다."
    };
  }

  if (includesAny(comparableText, referenceKeywords)) {
    return {
      reflectionStatus: "참고",
      reflectionReason: "계획수립, 검토, 구상 또는 불명확 표현이 확인되었습니다."
    };
  }

  return {
    reflectionStatus: "참고",
    reflectionReason: "제공 정보가 제한적이므로 자동판정상 참고자료로 분류했습니다."
  };
}
