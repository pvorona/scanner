import { useMemo, useState } from 'react';
import { Filters } from './Filters';
import { TokensTable } from './TokensTable';
import type {
  GetScannerResultParams,
  SerdeRankBy,
  OrderBy,
  SupportedChainName,
} from './types';

export function FilterableTable({
  initialFilter,
}: {
  initialFilter: GetScannerResultParams;
}) {
  const [sort, setSort] = useState<{
    rankBy: SerdeRankBy;
    orderBy: OrderBy;
  }>({
    rankBy: initialFilter.rankBy ?? 'volume',
    orderBy: initialFilter.orderBy ?? 'desc',
  });
  const [chain, setChain] = useState<SupportedChainName | null>(
    initialFilter.chain ?? null
  );
  const [excludeHoneypots, setExcludeHoneypots] = useState(
    initialFilter.isNotHP ?? false
  );
  const [minVolume, setMinVolume] = useState<number | null>(
    initialFilter.minVol24H ?? null
  );
  const [maxAge, setMaxAge] = useState<number | null>(
    initialFilter.maxAge ?? null
  );
  const [minLiquidity, setMinLiquidity] = useState<number | null>(
    initialFilter.minLiq ?? null
  );
  const filter = useMemo(() => {
    return {
      rankBy: sort.rankBy,
      orderBy: sort.orderBy,
      chain,
      minVol24H: minVolume,
      maxAge,
      minLiq: minLiquidity,
      isNotHP: excludeHoneypots,
    } satisfies GetScannerResultParams;
  }, [chain, minVolume, maxAge, minLiquidity, excludeHoneypots, sort]);

  return (
    <div>
      <div className="sticky top-0 z-20 bg-[#0b1c22] border-b border-[#1b2a2f]">
        <Filters
          chain={chain}
          minVolume={minVolume}
          maxAge={maxAge}
          minLiquidity={minLiquidity}
          excludeHoneypots={excludeHoneypots}
          onChainChange={setChain}
          onMinVolumeChange={setMinVolume}
          onMaxAgeChange={setMaxAge}
          onMinLiquidityChange={setMinLiquidity}
          onExcludeHoneypotsChange={setExcludeHoneypots}
        />
      </div>

      <TokensTable filter={filter} sort={sort} onSortChange={setSort} />
    </div>
  );
}
