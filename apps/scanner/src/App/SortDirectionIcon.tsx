import type { OrderBy } from './types';

export function SortDirectionIcon({
  active,
  orderBy,
}: {
  active: boolean;
  orderBy: OrderBy;
}) {
  if (!active) return null;

  const symbol = orderBy === 'asc' ? '▲' : '▼';

  return <span className="text-[10px] leading-none">{symbol}</span>;
}
