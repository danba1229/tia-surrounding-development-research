import SearchForm from "@/components/SearchForm";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <section className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 sm:px-6">
          <p className="text-sm font-semibold text-sky-700">교통영향평가 2장 작성 보조</p>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-normal text-ink sm:text-3xl">
                주변지역 개발계획 조사
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                사업지 주소를 기준으로 주변 교통영향평가 후보사업을 조회하고, 좌표 변환,
                거리계산, 자동판정 초안을 표로 정리합니다.
              </p>
            </div>
            <a
              className="inline-flex h-10 items-center justify-center rounded-md border border-line bg-paper px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              href="/embed"
            >
              embed 화면 열기
            </a>
          </div>
        </div>
      </section>
      <SearchForm />
    </main>
  );
}
