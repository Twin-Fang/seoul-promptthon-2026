import { Icon } from "./Icon";

interface CheckListProps {
  items: string[];
}

/** 체크 목록: 초록 체크 + 한 줄 (글자색은 놓인 면을 따름) */
export function CheckList({ items }: CheckListProps) {
  return (
    <ul className="flex flex-col gap-2.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-base">
          <Icon name="check" className="mt-1 size-4 text-verified" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
