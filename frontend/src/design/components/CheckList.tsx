import { Icon } from "./Icon";

interface CheckListProps {
  items: string[];
}

/** 체크 목록: 체크 표시 + 한 줄 */
export function CheckList({ items }: CheckListProps) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 text-base text-text">
          <Icon name="check" className="mt-1 size-4" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
