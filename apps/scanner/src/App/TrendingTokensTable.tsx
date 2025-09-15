import { useQuery } from '@tanstack/react-query';
import {
  chainIdToName,
  TRENDING_TOKENS_FILTERS,
  type GetScannerResultParams,
  type SupportedChainName,
} from './types';
import { getScanner } from './api';
import { useMemo, useState } from 'react';

export function TrendingTokensTable() {
  const [chain, setChain] = useState<SupportedChainName | null>(null);
  const [excludeHoneypots, setExcludeHoneypots] = useState(false);
  const params = useMemo(() => {
    return {
      ...TRENDING_TOKENS_FILTERS,
      chain,
      isNotHP: excludeHoneypots,
    } satisfies GetScannerResultParams;
  }, [chain, excludeHoneypots]);
  const query = useQuery({
    queryKey: ['trending-tokens', params],
    queryFn: () => getScanner(params),
    retry: false,
  });

  if (query.isLoading) {
    return <div>Loading...</div>;
  }

  if (query.isError) {
    return <div>Error: {query.error.message}</div>;
  }

  if (!query.data) {
    return <div>No data</div>;
  }

  return (
    <>
      <ChainFilter chain={chain} onChainChange={setChain} />
      <ExcludeHoneypotsFilter
        excludeHoneypots={excludeHoneypots}
        onExcludeHoneypotsChange={setExcludeHoneypots}
      />

      <table>
        <thead>
          <tr>
            <th>Token Name/Symbol (with chain name)</th>
            <th>Exchange (router or virtualRouter)</th>
            <th>Price (USD)</th>
            <th>Market Cap (see Market Cap Calculation section below)</th>
            <th>Volume (24h)</th>
            <th>Price Change (5m, 1h, 6h, 24h)</th>
            <th>Age</th>
            <th>Buys/Sells count</th>
            <th>Liquidity</th>
            <th>Audit indicators (verified, mintable, etc.)</th>
            <th>Social links indicators</th>
          </tr>
        </thead>
        <tbody>
          {query.data.pairs.map((pair) => (
            <tr key={pair.pairAddress}>
              <th>
                {pair.token0Symbol}/{pair.token1Symbol} (
                {chainIdToName(pair.chainId)})
              </th>
              <th>
                {pair.routerAddress} {pair.virtualRouterType}
              </th>
              <th>{pair.price}</th>
              <th>
                {(() => {
                  if (Number(pair.currentMcap) > 0) {
                    return pair.currentMcap;
                  }

                  if (Number(pair.initialMcap) > 0) {
                    return pair.initialMcap;
                  }

                  if (Number(pair.pairMcapUsd) > 0) {
                    return pair.pairMcapUsd;
                  }

                  if (Number(pair.pairMcapUsdInitial) > 0) {
                    return pair.pairMcapUsdInitial;
                  }

                  return 0;
                })()}
              </th>
              <th>{pair.volume}</th>
              <th>
                {pair.diff5M}, {pair.diff1H}, {pair.diff6H}, {pair.diff24H}
              </th>
              <th>{pair.age}</th>
              <th>
                {pair.buys}/{pair.sells}
              </th>
              <th>{pair.liquidity}</th>
              {/* TODO */}
              <th>Audit indicators (verified, mintable, etc.)</th>
              {/* TODO */}
              <th>Social links indicators</th>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function ChainFilter({
  chain,
  onChainChange,
}: {
  chain: SupportedChainName | null;
  onChainChange: (chain: SupportedChainName | null) => void;
}) {
  return (
    <div>
      Chain
      <label>
        <input
          type="radio"
          name="chain"
          checked={chain === null}
          onChange={() => onChainChange(null)}
        />
        All Chains
      </label>
      <label>
        <input
          type="radio"
          name="chain"
          value="ETH"
          checked={chain === 'ETH'}
          onChange={() => onChainChange('ETH')}
        />
        ETH
      </label>
      <label>
        <input
          type="radio"
          name="chain"
          value="SOL"
          checked={chain === 'SOL'}
          onChange={() => onChainChange('SOL')}
        />
        SOL
      </label>
      <label>
        <input
          type="radio"
          name="chain"
          value="BASE"
          checked={chain === 'BASE'}
          onChange={() => onChainChange('BASE')}
        />
        BASE
      </label>
      <label>
        <input
          type="radio"
          name="chain"
          value="BSC"
          checked={chain === 'BSC'}
          onChange={() => onChainChange('BSC')}
        />
        BSC
      </label>
    </div>
  );
}

function ExcludeHoneypotsFilter({
  excludeHoneypots,
  onExcludeHoneypotsChange,
}: {
  excludeHoneypots: boolean;
  onExcludeHoneypotsChange: (excludeHoneypots: boolean) => void;
}) {
  return (
    <div>
      <label>
        <input
          type="checkbox"
          checked={excludeHoneypots}
          onChange={() => onExcludeHoneypotsChange(!excludeHoneypots)}
        />
        Exclude Honeypots
      </label>
    </div>
  );
}
