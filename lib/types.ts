export type ProjectTypeFilter = "전체" | "건축물" | "개발사업";

export type GeocodeStatus = "success" | "failed";

export type ReflectionStatus = "반영" | "반영검토" | "참고" | "제외후보";

export type TiaSearchRequest = {
  siteName: string;
  siteAddress: string;
  radiusMeters: number;
  startYear?: number | null;
  endYear?: number | null;
  sido?: string;
  sigungu?: string;
  projectType: ProjectTypeFilter;
};

export type SiteInfo = {
  name: string;
  address: string;
  longitude: number;
  latitude: number;
  matchedAddress: string;
};

export type TiaProject = {
  id: string;
  projectName: string;
  location: string;
  projectType: string;
  facilityType?: string;
  projectPeriod?: string;
  siteArea?: string;
  grossFloorArea?: string;
  householdCount?: string;
  developer?: string;
  reviewResult?: string;
  registeredDate?: string;
  source: "TIA_API";
  raw: unknown;
};

export type TiaProjectResult = TiaProject & {
  longitude: number | null;
  latitude: number | null;
  matchedAddress?: string;
  geocodeStatus: GeocodeStatus;
  distanceMeters: number | null;
  distanceKm: number | null;
  reflectionStatus: ReflectionStatus;
  reflectionReason: string;
};

export type TiaSearchSummary = {
  totalRawCount: number;
  geocodedCount: number;
  withinRadiusCount: number;
  reflectCount: number;
  reviewCount: number;
  referenceCount: number;
  excludedCount: number;
};

export type TiaSearchResponse = {
  site: SiteInfo;
  summary: TiaSearchSummary;
  results: TiaProjectResult[];
};

export type ApiErrorResponse = {
  error: string;
  detail?: string;
};

export type GeocodeResponse =
  | {
      success: true;
      x: number;
      y: number;
      matchedAddress: string;
    }
  | {
      success: false;
      error: string;
      detail?: string;
    };
