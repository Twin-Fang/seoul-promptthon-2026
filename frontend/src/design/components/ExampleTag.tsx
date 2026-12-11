import { Badge } from "./Badge";

/** 예시 값 칸에 붙이는 작은 표시 (실제 데이터로 보이지 않게) */
export function ExampleTag({ label }: { label: string }) {
  return <Badge tone="outline">{label}</Badge>;
}
