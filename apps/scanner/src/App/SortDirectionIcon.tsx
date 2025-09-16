import type { OrderBy } from './types';

export function SortDirectionIcon({ orderBy }: { orderBy: OrderBy }) {
  const symbol = orderBy === 'asc' ? '▲' : '▼';

  return <span className="text-[10px] leading-none">{symbol}</span>;
}
