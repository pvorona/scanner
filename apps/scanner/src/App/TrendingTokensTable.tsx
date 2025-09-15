import { useQuery } from '@tanstack/react-query';
import {
  chainIdToName,
  TRENDING_TOKENS_FILTERS,
  type GetScannerResultParams,
  type ScannerResult,
  type SupportedChainName,
} from './types';
import { getScanner } from './api';
import {
  createContext,
  memo,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
} from 'react';
import { WebSocketConnectionContext } from './WebSocketConnectionContext';
import {
  ChainFilter,
  MinVolumeFilter,
  MaxAgeFilter,
  MinLiquidityFilter,
  ExcludeHoneypotsFilter,
} from './Filters';
import { animateOnce } from './animateOnce';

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
  const queryKey = ['trending-tokens', filter];
  const query = useQuery({
    queryKey,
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

      {(() => {
        if (query.isLoading) {
          return <div>Loading...</div>;
        }

        if (query.isError) {
          return <div>Error: {query.error.message}</div>;
        }

        if (!query.data) {
          return <div>No data</div>;
        }

        return <TableWrapper pairs={query.data.pairs} />;
      })()}
    </>
  );
}

type PairAddress = string;
type PairsStore = {
  byId: Record<PairAddress, ScannerResult>;
  ids: PairAddress[];
};
type PairsStoreAction = {
  type: 'update_pair';
  payload: {
    id: PairAddress;
    patch: Partial<ScannerResult>;
  };
};

const PairsStoreContext = createContext<PairsStore>({
  ids: [],
  byId: {},
});

const PairsStoreDispatchContext = createContext<Dispatch<PairsStoreAction>>(
  () => {
    throw new Error('Dispatch function not found');
  }
);

function TableWrapper({ pairs }: { pairs: readonly ScannerResult[] }) {
  const initialState = useMemo(() => {
    const ids: PairAddress[] = [];
    const byId: Record<PairAddress, ScannerResult> = {};

    for (const pair of pairs) {
      ids.push(pair.pairAddress);
      byId[pair.pairAddress] = pair;
    }

    return { byId, ids } satisfies PairsStore;
  }, [pairs]);

  const [state, dispatch] = useReducer<PairsStore, [PairsStoreAction]>(
    (state, action) => {
      if (action.type === 'update_pair') {
        return {
          ...state,
          byId: {
            ...state.byId,
            [action.payload.id]: {
              ...state.byId[action.payload.id],
              ...action.payload.patch,
            },
          },
        };
      }

      throw new Error(`Unknown action type: ${action.type}`);
    },
    initialState
  );

  const ws = useContext(WebSocketConnectionContext);

  useEffect(() => {
    if (!ws) {
      return;
    }

    return ws.onMessage((message) => {
      if (message.event === 'tick') {
        console.log('tick', message.data);

        const latestNonOutlierSwap = message.data.swaps.findLast(
          (swap) => !swap.isOutlier
        );

        if (!latestNonOutlierSwap) {
          return;
        }

        const pair = state.byId[message.data.pair.pair];

        if (!pair) {
          throw new Error(`Pair not found: ${message.data.pair.pair}`);
        }

        const totalSupply = parseFloat(pair.token1TotalSupplyFormatted);
        const newPrice = parseFloat(latestNonOutlierSwap.priceToken1Usd);
        const newMarketCap = totalSupply * newPrice;

        dispatch({
          type: 'update_pair',
          payload: {
            id: message.data.pair.pair,
            patch: {
              price: newPrice.toString(),
              currentMcap: newMarketCap.toString(),
            },
          },
        });

        return;
      }

      if (message.event === 'pair-stats') {
        console.log('pair-stats', message.data);

        dispatch({
          type: 'update_pair',
          payload: {
            id: message.data.pair.pairAddress,
            patch: {
              isMintAuthDisabled: message.data.pair.mintAuthorityRenounced,
              isFreezeAuthDisabled: message.data.pair.freezeAuthorityRenounced,
              honeyPot: !message.data.pair.token1IsHoneypot,
              contractVerified: message.data.pair.isVerified,
              discordLink: message.data.pair.linkDiscord,
              telegramLink: message.data.pair.linkTelegram,
              twitterLink: message.data.pair.linkTwitter,
              webLink: message.data.pair.linkWebsite,
              dexPaid: message.data.pair.dexPaid,
            },
          },
        });

        return;
      }

      if (message.event === 'scanner-pairs') {
        console.log('scanner-pairs', message.data);

        return;
      }
    });
  }, [state.byId, ws]);

  return (
    <PairsStoreContext.Provider value={state}>
      <PairsStoreDispatchContext.Provider value={dispatch}>
        <Table ids={state.ids} />
      </PairsStoreDispatchContext.Provider>
    </PairsStoreContext.Provider>
  );
}

function Table({ ids }: { ids: readonly PairAddress[] }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Token Name/Symbol (with chain name)</th>
          <th>Exchange (router or virtualRouter)</th>
          <th>Price (USD)</th>
          <th>Market Cap</th>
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
        {ids.map((id) => (
          <TableRowWrapper key={id} pairAddress={id} />
        ))}
      </tbody>
    </table>
  );
}

function TableRowWrapper({ pairAddress }: { pairAddress: PairAddress }) {
  const context = useContext(PairsStoreContext);
  const pair = context.byId[pairAddress];

  if (!pair) {
    throw new Error(`Pair not found: ${pairAddress}`);
  }

  return <TableRow pair={pair} />;
}

const TableRow = memo(function TableRow({ pair }: { pair: ScannerResult }) {
  const previousPrice = useRef<number | null>(null);
  const rowRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    if (rowRef.current === null) {
      return;
    }

    const newPrice = parseFloat(pair.price);
    const oldPrice = previousPrice.current;

    if (oldPrice !== null) {
      if (newPrice > oldPrice) {
        animateOnce(rowRef.current, 'animate-price-increased');

        return;
      }

      if (newPrice < oldPrice) {
        animateOnce(rowRef.current, 'animate-price-decreased');

        return;
      }
    }

    previousPrice.current = newPrice;
  }, [pair.price]);

  return (
    <tr ref={rowRef}>
      <th>
        {pair.token0Symbol}/{pair.token1Symbol} ({chainIdToName(pair.chainId)})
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
      <th>
        <AuditIndicators pair={pair} />
      </th>
      <th>
        <SocialLinks pair={pair} />
      </th>
    </tr>
  );
});

function AuditIndicators({ pair }: { pair: ScannerResult }) {
  return (
    <div className="flex gap-2">
      {!pair.isMintAuthDisabled && <div>Mintable</div>}
      {!pair.isFreezeAuthDisabled && <div>Freezable</div>}
      {pair.honeyPot && <div>Honeypot</div>}
      {pair.contractVerified && <div>Contract Verified</div>}
      {pair.dexPaid && <div>DexPaid</div>}
    </div>
  );
}

function SocialLinks({ pair }: { pair: ScannerResult }) {
  return (
    <div className="flex gap-2">
      {pair.telegramLink && (
        <a href={pair.telegramLink} target="_blank" rel="noopener noreferrer">
          Telegram
        </a>
      )}
      {pair.discordLink && (
        <a href={pair.discordLink} target="_blank" rel="noopener noreferrer">
          Discord
        </a>
      )}
      {pair.twitterLink && (
        <a href={pair.twitterLink} target="_blank" rel="noopener noreferrer">
          Twitter
        </a>
      )}
      {pair.webLink && (
        <a href={pair.webLink} target="_blank" rel="noopener noreferrer">
          Website
        </a>
      )}
    </div>
  );
}
