# TIA 주변지역 개발계획 조사 보조 웹앱

교통영향평가 2장 "주변지역 개발계획" 작성을 보조하기 위한 Next.js/Vercel 기반 웹앱입니다. 사업지 주소를 입력하면 좌표를 변환하고, 국토교통부 교통영향평가정보지원시스템 API에서 후보사업을 조회한 뒤 후보사업 위치 좌표화, 거리계산, 자동판정, 표 출력까지 처리합니다.

## 1차 버전 범위

- 사업지 주소 입력 및 카카오 Local API 기반 좌표 변환
- 교통영향평가 후보사업 API 조회
- 후보사업 위치 주소 좌표 변환
- 사업지와 후보사업 간 Haversine 거리계산
- 검색반경 내 사업 중심 표 출력
- 반영 / 반영검토 / 참고 / 제외후보 자동판정
- 표 복사, CSV 다운로드, 2장 문장 초안 복사
- `/embed` 경로를 통한 티스토리 iframe 삽입용 간소화 화면

## 제외 기능

1차 버전에서는 아래 기능을 구현하지 않습니다.

- 지자체 고시공고 검색
- 토지이음 데이터 연계
- 건축인허가 데이터 연계
- 정비사업 데이터 연계
- PDF/HWP 자동 수집 및 분석

관련 기능은 이후 확장을 위해 TODO 범위로만 남겨둡니다.

## 환경변수 설정

`.env.example`을 참고해 로컬에서는 `.env.local`을 만들고, Vercel에서는 Project Settings의 Environment Variables에 같은 값을 등록합니다.

```bash
KAKAO_REST_API_KEY=
DATA_GO_KR_SERVICE_KEY=
TIA_API_BASE_URL=
TIA_API_OPERATION_PATH=
```

API 키는 클라이언트에 노출하지 않습니다. 카카오와 공공데이터포털 API 호출은 모두 Next.js 서버 API Route에서만 수행합니다.

## 로컬 실행

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 엽니다.

## Vercel 배포

1. GitHub 저장소에 프로젝트를 push합니다.
2. Vercel에서 해당 저장소를 import합니다.
3. Environment Variables에 아래 값을 등록합니다.
   - `KAKAO_REST_API_KEY`
   - `DATA_GO_KR_SERVICE_KEY`
   - `TIA_API_BASE_URL`
   - `TIA_API_OPERATION_PATH`
4. Framework Preset은 Next.js로 둡니다.
5. Deploy를 실행합니다.

## 티스토리 iframe 삽입 예시

Vercel 배포 URL이 `https://example.vercel.app`이라면 아래처럼 삽입할 수 있습니다.

```html
<iframe
  src="https://example.vercel.app/embed"
  width="100%"
  height="900"
  style="border:0;"
  loading="lazy"
></iframe>
```

## API Route

### POST `/api/geocode`

입력:

```json
{
  "address": "서울특별시 ..."
}
```

출력:

```json
{
  "success": true,
  "x": 127.0,
  "y": 37.0,
  "matchedAddress": "서울특별시 ..."
}
```

### POST `/api/tia/search`

입력:

```json
{
  "siteName": "사업지명",
  "siteAddress": "서울특별시 ...",
  "radiusMeters": 2000,
  "startYear": 2021,
  "endYear": 2026,
  "sido": "서울특별시",
  "sigungu": "송파구",
  "projectType": "전체"
}
```

출력은 사업지 좌표, 요약 통계, 후보사업 결과 배열을 포함합니다.

## 교통영향평가 API adapter 수정 안내

공공데이터포털 신청 URL:

https://www.data.go.kr/iim/api/selectDevAcountRequestForm.do?publicDataDetailPk=uddi:fe3f4ccd-57ea-4b79-b77a-cdbed1484bf4_202308241603

공공데이터 API의 정확한 endpoint, 요청변수명, 응답 필드명은 활용신청 후 제공되는 Swagger 또는 활용가이드를 기준으로 확인해야 합니다.

현재 `lib/tiaApi.ts`에는 임시 요청변수명과 여러 가능 필드명을 받아들이는 adapter가 들어 있습니다. 실제 활용가이드 확인 후 아래 부분을 반드시 수정하세요.

- `buildTiaApiParams()`: 실제 요청 파라미터명
- `normalizeTiaProjects()`: 실제 응답 필드명
- `TIA_API_BASE_URL`: API 기본 URL
- `TIA_API_OPERATION_PATH`: operation path

## 오류 처리

앱은 아래 오류를 사용자에게 표시하도록 구성되어 있습니다.

- 사업지 주소 좌표 변환 실패
- 카카오 API 호출 실패
- 교통영향평가 API 호출 실패
- 공공데이터 인증키 오류
- 교통영향평가 API 응답 형식 오류
- 후보사업 좌표 변환 실패
- 검색 결과 없음

## 구현 메모

- 후보사업 주소 좌표화는 서버에서 순차 처리합니다.
- 동일 주소는 서버 메모리 캐시로 중복 geocoding을 줄입니다.
- 후보사업이 많을 경우 1차 버전에서는 최대 100건까지 좌표 변환합니다.
- API 응답이 비어도 화면이 깨지지 않도록 빈 배열을 처리합니다.
- 개발 모드에서는 교통영향평가 API raw 응답을 `console.debug`로 확인할 수 있습니다.
