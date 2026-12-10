// 시연에 보여 주는 가짜 쇼츠 주소
const SAMPLE_SHORTS_URL = "https://youtube.com/shorts/S30UL1T?si=dkal1944s1";

/** 링크 방법 시연: 주소가 타이핑되듯 나타나는 흰 판 (장식) */
export function LinkMethodDemo({ copyChip }: { copyChip: string }) {
  return (
    <div aria-hidden className="mx-auto w-5/6 animate-float">
      <div className="seoulit-fade-bottom h-48 rounded-t-field bg-surface p-6 shadow-glow sm:p-9">
        <div className="flex items-center gap-3 rounded-field border border-border-strong py-2 pr-2 pl-4">
          <span className="seoulit-typing min-w-0 flex-1 truncate text-base">
            {SAMPLE_SHORTS_URL}
          </span>
          <span className="shrink-0 rounded-full border border-border-strong px-3 py-2 text-xs">
            {copyChip}
          </span>
        </div>
      </div>
    </div>
  );
}
