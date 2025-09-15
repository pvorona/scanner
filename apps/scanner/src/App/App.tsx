import { useMemo, useState } from 'react';
import {
  ChainFilter,
  ExcludeHoneypotsFilter,
  MaxAgeFilter,
  MinLiquidityFilter,
  MinVolumeFilter,
} from './Filters';
import { TokensTable } from './TokensTable';
import {
  NEW_TOKENS_FILTERS,
  TRENDING_TOKENS_FILTERS,
  type GetScannerResultParams,
  type SupportedChainName,
} from './types';

export function App() {
  const [chain, setChain] = useState<SupportedChainName | null>(null);
  const [excludeHoneypots, setExcludeHoneypots] = useState(false);
  const [minVolume, setMinVolume] = useState<number | null>(null);
  const [maxAge, setMaxAge] = useState<number | null>(null);
  const [minLiquidity, setMinLiquidity] = useState<number | null>(null);
  const trendingFilter = useMemo(() => {
    return {
      ...TRENDING_TOKENS_FILTERS,
      chain,
      minVol24H: minVolume,
      maxAge,
      minLiq: minLiquidity,
      isNotHP: excludeHoneypots,
    } satisfies GetScannerResultParams;
  }, [chain, minVolume, maxAge, minLiquidity, excludeHoneypots]);
  const newTokensFilter = useMemo(() => {
    return {
      ...NEW_TOKENS_FILTERS,
      chain,
      minVol24H: minVolume,
      maxAge,
      minLiq: minLiquidity,
      isNotHP: excludeHoneypots,
    } satisfies GetScannerResultParams;
  }, [chain, minVolume, maxAge, minLiquidity, excludeHoneypots]);

  return (
    <div>
      <div className="sticky top-0 z-20 bg-[#0b1c22] border-b border-[#1b2a2f]">
        <div className="flex flex-wrap items-center gap-4 px-2.5 py-2 text-[11px] uppercase tracking-wide text-gray-300">
          <ChainFilter chain={chain} onChainChange={setChain} />
          <MinVolumeFilter
            minVolume={minVolume}
            onMinVolumeChange={setMinVolume}
          />
          <MaxAgeFilter maxAge={maxAge} onMaxAgeChange={setMaxAge} />
          <MinLiquidityFilter
            minLiquidity={minLiquidity}
            onMinLiquidityChange={setMinLiquidity}
          />
          <ExcludeHoneypotsFilter
            excludeHoneypots={excludeHoneypots}
            onExcludeHoneypotsChange={setExcludeHoneypots}
          />
        </div>
      </div>

      <div className="flex">
        <TokensTable filter={trendingFilter} />
        <TokensTable filter={newTokensFilter} />
      </div>
    </div>
  );
}
