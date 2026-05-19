type KakaoAddressDocument = {
  address_name?: string;
  x?: string;
  y?: string;
};

type KakaoAddressResponse = {
  documents?: KakaoAddressDocument[];
  meta?: unknown;
};

export type GeocodeSuccess = {
  x: number;
  y: number;
  matchedAddress: string;
};

const geocodeCache = new Map<string, GeocodeSuccess | null>();

function normalizeAddress(address: string) {
  return address.trim().replace(/\s+/g, " ");
}

export async function geocodeAddress(address: string): Promise<GeocodeSuccess | null> {
  const normalized = normalizeAddress(address);

  if (!normalized) {
    return null;
  }

  if (geocodeCache.has(normalized)) {
    return geocodeCache.get(normalized) ?? null;
  }

  const apiKey = process.env.KAKAO_REST_API_KEY;
  if (!apiKey) {
    throw new Error("KAKAO_REST_API_KEY 환경변수가 설정되지 않았습니다.");
  }

  const url = new URL("https://dapi.kakao.com/v2/local/search/address.json");
  url.searchParams.set("query", normalized);

  const response = await fetch(url, {
    headers: {
      Authorization: `KakaoAK ${apiKey}`
    },
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`카카오 API 호출 실패: ${response.status}`);
  }

  const payload = (await response.json()) as KakaoAddressResponse;
  const document = payload.documents?.[0];
  const x = Number(document?.x);
  const y = Number(document?.y);

  if (!document?.address_name || !Number.isFinite(x) || !Number.isFinite(y)) {
    geocodeCache.set(normalized, null);
    return null;
  }

  const result = {
    x,
    y,
    matchedAddress: document.address_name
  };

  geocodeCache.set(normalized, result);
  return result;
}
