import { useQuery } from '@tanstack/react-query';
import {
  chainIdToName,
  TRENDING_TOKENS_FILTERS,
  type GetScannerResultParams,
  type SupportedChainName,
} from './types';
import { getScanner } from './api';
import { useContext, useEffect, useMemo, useState } from 'react';
import { WebSocketConnectionContext } from './WebSocketConnectionContext';

export function TrendingTokensTable() {
  const [chain, setChain] = useState<SupportedChainName | null>(null);
  const [excludeHoneypots, setExcludeHoneypots] = useState(false);
  const [minVolume, setMinVolume] = useState<number | null>(null);
  const [maxAge, setMaxAge] = useState<number | null>(null);
  const [minLiquidity, setMinLiquidity] = useState<number | null>(null);
  const filter = useMemo(() => {
    return {
      ...TRENDING_TOKENS_FILTERS,
      chain,
      minVol24H: minVolume,
      maxAge,
      minLiq: minLiquidity,
      isNotHP: excludeHoneypots,
    } satisfies GetScannerResultParams;
  }, [chain, minVolume, maxAge, minLiquidity, excludeHoneypots]);
  const query = useQuery({
    queryKey: ['trending-tokens', filter],
    queryFn: () => getScanner(filter),
    retry: false,
  });

  const ws = useContext(WebSocketConnectionContext);

  useEffect(() => {
    if (!ws) {
      console.log('WebSocket connection not found');

      return;
    }

    ws.send({
      event: 'scanner-filter',
      data: filter,
    });

    return () => {
      ws.send({
        event: 'unsubscribe-scanner-filter',
        data: filter,
      });
    };
  }, [ws, filter]);

  useEffect(() => {
    if (!ws) {
      console.log('WebSocket connection not found');

      return;
    }

    if (!query.data) {
      console.log('No data');

      return;
    }

    for (const pair of query.data.pairs) {
      ws.send({
        event: 'subscribe-pair',
        data: {
          pair: pair.pairAddress,
          token: pair.token1Address,
          chain: chainIdToName(pair.chainId),
        },
      });

      ws.send({
        event: 'subscribe-pair-stats',
        data: {
          pair: pair.pairAddress,
          token: pair.token1Address,
          chain: chainIdToName(pair.chainId),
        },
      });
    }

    return () => {
      for (const pair of query.data.pairs) {
        ws.send({
          event: 'unsubscribe-pair',
          data: {
            pair: pair.pairAddress,
            token: pair.token1Address,
            chain: chainIdToName(pair.chainId),
          },
        });

        ws.send({
          event: 'unsubscribe-pair-stats',
          data: {
            pair: pair.pairAddress,
            token: pair.token1Address,
            chain: chainIdToName(pair.chainId),
          },
        });
      }
    };
  }, [query.data, ws, chain]);

  console.log('TrendingTokensTable render');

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
      <MinVolumeFilter minVolume={minVolume} onMinVolumeChange={setMinVolume} />
      <MaxAgeFilter maxAge={maxAge} onMaxAgeChange={setMaxAge} />
      <MinLiquidityFilter
        minLiquidity={minLiquidity}
        onMinLiquidityChange={setMinLiquidity}
      />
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

const ALL_VOLUMES_VALUE = '';
function MinVolumeFilter({
  minVolume,
  onMinVolumeChange,
}: {
  minVolume: number | null;
  onMinVolumeChange: (minVolume: number | null) => void;
}) {
  return (
    <label>
      Min Volume
      <select
        value={minVolume ?? ALL_VOLUMES_VALUE}
        onChange={(event) =>
          onMinVolumeChange(
            event.target.value === ALL_VOLUMES_VALUE
              ? null
              : Number(event.target.value)
          )
        }
      >
        <option value={ALL_VOLUMES_VALUE}>All</option>
        <option value={1000}>$1k</option>
        <option value={5000}>$5k</option>
        <option value={10000}>$10k</option>
        <option value={50000}>$50k</option>
        <option value={100000}>$100k</option>
        <option value={250000}>$250k</option>
        <option value={500000}>$500k</option>
        <option value={1000000}>$1M</option>
      </select>
    </label>
  );
}

const ALL_AGES_VALUE = '';
function MaxAgeFilter({
  maxAge,
  onMaxAgeChange,
}: {
  maxAge: number | null;
  onMaxAgeChange: (maxAge: number | null) => void;
}) {
  return (
    <label>
      Max Age
      <select
        value={maxAge ?? ALL_AGES_VALUE}
        onChange={(event) =>
          onMaxAgeChange(
            event.target.value === ALL_AGES_VALUE
              ? null
              : Number(event.target.value)
          )
        }
      >
        <option value={ALL_AGES_VALUE}>All</option>
        <option value={1 * 60 * 60}>1 hour</option>
        <option value={3 * 60 * 60}>3 hours</option>
        <option value={6 * 60 * 60}>6 hours</option>
        <option value={12 * 60 * 60}>12 hours</option>
        <option value={24 * 60 * 60}>24 hours</option>
        <option value={3 * 24 * 60 * 60}>3 days</option>
        <option value={7 * 24 * 60 * 60}>7 days</option>
      </select>
    </label>
  );
}

const ALL_LIQUIDITIES_VALUE = '';
function MinLiquidityFilter({
  minLiquidity,
  onMinLiquidityChange,
}: {
  minLiquidity: number | null;
  onMinLiquidityChange: (minLiquidity: number | null) => void;
}) {
  return (
    <label>
      Min Liquidity
      <select
        value={minLiquidity ?? ALL_LIQUIDITIES_VALUE}
        onChange={(event) =>
          onMinLiquidityChange(
            event.target.value === ALL_LIQUIDITIES_VALUE
              ? null
              : Number(event.target.value)
          )
        }
      >
        <option value={ALL_LIQUIDITIES_VALUE}>All</option>
        <option value={1000}>$1k</option>
        <option value={5000}>$5k</option>
        <option value={10000}>$10k</option>
        <option value={50000}>$50k</option>
        <option value={100000}>$100k</option>
        <option value={250000}>$250k</option>
        <option value={500000}>$500k</option>
        <option value={1000000}>$1M</option>
      </select>
    </label>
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
