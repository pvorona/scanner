import { useMemo, useState } from 'react';
import { Filters } from './Filters';
import { TokensTable } from './Table';
import type {
  GetScannerResultParams,
  SerdeRankBy,
  OrderBy,
  SupportedChainName,
} from './types';
import {
  ALL_AGES_VALUE,
  ALL_CHAINS_VALUE,
  ALL_LIQUIDITIES_VALUE,
  ALL_VOLUMES_VALUE,
} from '../constants';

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
    initialFilter.chain ?? ALL_CHAINS_VALUE
  );
  const [excludeHoneypots, setExcludeHoneypots] = useState(
    initialFilter.isNotHP ?? false
  );
  const [minVolume, setMinVolume] = useState<number | null>(
    initialFilter.minVol24H ?? ALL_VOLUMES_VALUE
  );
  const [maxAge, setMaxAge] = useState<number | null>(
    initialFilter.maxAge ?? ALL_AGES_VALUE
  );
  const [minLiquidity, setMinLiquidity] = useState<number | null>(
    initialFilter.minLiq ?? ALL_LIQUIDITIES_VALUE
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
    <div className="flex flex-col h-full min-h-0">
      <div className="sticky top-0 z-20 bg-[#0b1c22] border-b border-[#1b2a2f] shrink-0">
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

      <div className="flex-1 min-h-0">
        <TokensTable filter={filter} sort={sort} onSortChange={setSort} />
      </div>
    </div>
  );
}
