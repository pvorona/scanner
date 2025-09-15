import { useInfiniteQuery } from '@tanstack/react-query';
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
import { formatTimeSince } from './formatTimeSince';
import { useStateRef } from './useStateRef';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  compactDisplay: 'short',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

const numberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  compactDisplay: 'short',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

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
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => getScanner({ ...filter, page: pageParam }),
    retry: false,
    initialPageParam: 1,
    getNextPageParam: (lastPage, pages) => pages.length + 1,
  });

  const ws = useContext(WebSocketConnectionContext);

  useEffect(() => {
    if (!ws) {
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
      return;
    }

    if (!query.data) {
      return;
    }

    const pairs = query.data.pages.flatMap((page) => page.pairs);

    for (const pair of pairs) {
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
      for (const pair of pairs) {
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

        return (
          <TableWrapper
            // TODO: Preserve updated pairs from previous pages
            pairs={query.data.pages.flatMap((page) => page.pairs)}
            onScrolledToBottom={() => query.fetchNextPage()}
          />
        );
      })()}
    </>
  );
}

type PairAddress = string;
type PairsStore = {
  byId: Record<PairAddress, ScannerResult>;
  ids: PairAddress[];
};
type PairsStoreAction =
  | {
      type: 'update_pair';
      payload: {
        id: PairAddress;
        patch: Partial<ScannerResult>;
      };
    }
  | {
      type: 'reset';
      payload: PairsStore;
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

function TableWrapper({
  pairs,
  onScrolledToBottom,
}: {
  pairs: readonly ScannerResult[];
  onScrolledToBottom: () => void;
}) {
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

      if (action.type === 'reset') {
        return action.payload;
      }

      throw new Error(`Unknown action type: ${action}`);
    },
    initialState
  );

  useEffect(() => {
    dispatch({ type: 'reset', payload: initialState });
  }, [initialState]);

  const ws = useContext(WebSocketConnectionContext);

  useEffect(() => {
    if (!ws) {
      return;
    }

    return ws.onMessage((message) => {
      if (message.event === 'tick') {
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
        return;
      }
    });
  }, [state.byId, ws]);

  return (
    <PairsStoreContext.Provider value={state}>
      <PairsStoreDispatchContext.Provider value={dispatch}>
        <Table ids={state.ids} onScrolledToBottom={onScrolledToBottom} />
      </PairsStoreDispatchContext.Provider>
    </PairsStoreContext.Provider>
  );
}

function Table({
  ids,
  onScrolledToBottom,
}: {
  ids: readonly PairAddress[];
  onScrolledToBottom: () => void;
}) {
  const [bottomElement, setBottomElement] =
    useState<HTMLTableRowElement | null>(null);
  const onScrolledToBottomRef = useStateRef(onScrolledToBottom);

  useEffect(() => {
    if (!bottomElement) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            onScrolledToBottomRef.current();
          }
        }
      },
      { rootMargin: '800px' }
    );

    observer.observe(bottomElement);

    return () => {
      observer.disconnect();
    };
  }, [bottomElement, onScrolledToBottomRef]);

  return (
    <div className="w-full overflow-auto">
      <table className="table-fixed w-full border-separate border-spacing-0 text-xs">
        <thead className="sticky top-0 z-10 text-left text-[11px] uppercase tracking-wide text-gray-300">
          <tr className="bg-[#0b1c22]">
            <th className="sticky left-0 px-2.5 py-2 shadow-[1px_0_0_0] shadow-[#1b2a2f] min-w-[196px] text-white">
              Token
            </th>
            <th className="pr-2.5 py-2 min-w-[110px] text-right">Price</th>
            <th className="pr-2.5 py-2 min-w-[55px] text-right">Age</th>
            <th className="pr-2.5 py-2 min-w-[120px] text-right">Volume</th>
            <th className="pr-2.5 py-2 min-w-[120px] text-right">
              Transactions
            </th>
            <th className="pr-2.5 py-2 min-w-[80px] text-right">Market Cap</th>
            <th className="pr-2.5 py-2 min-w-[140px] text-right">Liquidity</th>
            <th className="pr-2.5 py-2 min-w-[140px] text-right">5m</th>
            <th className="pr-2.5 py-2 min-w-[140px] text-right">1h</th>
            <th className="pr-2.5 py-2 min-w-[140px] text-right">6h</th>
            <th className="pr-2.5 py-2 min-w-[140px] text-right">24h</th>
            <th className="py-2 min-w-[250px] text-right">Audit</th>
          </tr>
        </thead>
        <tbody>
          {ids.map((id) => (
            <TableRowWrapper key={id} pairAddress={id} />
          ))}
          <tr ref={setBottomElement} />
        </tbody>
      </table>
    </div>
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
  return (
    <tr className="group even:bg-[#121417] odd:bg-black hover:bg-[#0b1c22] text-gray-300 font-mono text-right text-xs divide-x divide-[#1b2a2f] shadow-[0_1px_0_0] shadow-[#1b2a2f]">
      <td className="sticky left-0 px-2.5 py-2 shadow-[1px_0_0_0] shadow-[#1b2a2f] group-even:bg-[#121417] group-odd:bg-black group-hover:bg-[#0b1c22] min-w-[196px] text-left font-sans leading-5">
        <div className="flex flex-col gap-1">
          <div>
            {pair.token0Symbol}/{pair.token1Symbol}
          </div>
          <div>
            {(() => {
              const chainName = chainIdToName(pair.chainId);
              const src = (() => {
                if (chainName === 'ETH') return '/chains/eth.svg';
                if (chainName === 'BSC') return '/chains/bsc.svg';
                if (chainName === 'BASE') return '/chains/base.svg';
                if (chainName === 'SOL') return '/chains/sol.svg';
                throw new Error(`Unknown chain name: ${chainName}`);
              })();

              return (
                <span className="inline-flex items-center gap-1 align-middle">
                  <img
                    src={src}
                    alt={chainName}
                    className="inline-block size-4"
                  />
                  <span>{chainName}</span>
                </span>
              );
            })()}
          </div>
          <div>
            <SocialLinks pair={pair} />
          </div>
          {/* TODO */}
          {/* <div>
            {pair.routerAddress} {pair.virtualRouterType}
          </div> */}
        </div>
      </td>
      <td className="w-full pr-2.5 py-1 truncate min-w-[110px] text-white">
        <PairPrice pair={pair} />
      </td>
      <td className="w-full pr-2.5 py-1 truncate min-w-[55px] text-white">
        {formatTimeSince(pair.age)}
      </td>
      <td className="w-full pr-2.5 py-3 truncate min-w-[120px]">
        {currencyFormatter.format(Number(pair.volume))}
      </td>
      <td className="w-full pr-2.5 py-3 truncate min-w-[120px]">
        <div>
          {numberFormatter.format((pair.buys ?? 0) + (pair.sells ?? 0))}
        </div>
        <div>
          <span className="text-green-500">
            {numberFormatter.format(pair.buys ?? 0)}
          </span>
          <span className="mx-[2px]">/</span>
          <span className="text-red-500">
            {numberFormatter.format(pair.sells ?? 0)}
          </span>
        </div>
      </td>
      <td className="w-full pr-2.5 py-1 truncate min-w-[80px] text-white">
        {currencyFormatter.format(
          Number(
            (() => {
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
            })()
          )
        )}
      </td>
      <td className="w-full pr-2.5 py-3 truncate min-w-[140px] text-white">
        {currencyFormatter.format(Number(pair.liquidity))}
      </td>
      <td className="w-full pr-2.5 py-1 truncate min-w-[80px] leading-[46px]">
        {formatDiff(pair.diff5M)}
      </td>
      <td className="w-full pr-2.5 py-1 truncate min-w-[80px] leading-[46px]">
        {formatDiff(pair.diff1H)}
      </td>
      <td className="w-full pr-2.5 py-1 truncate min-w-[80px] leading-[46px]">
        {formatDiff(pair.diff6H)}
      </td>
      <td className="w-full pr-2.5 py-1 truncate min-w-[80px] leading-[46px]">
        {formatDiff(pair.diff24H)}
      </td>
      <td className="w-full py-2.5 min-w-[250px]">
        <AuditIndicators pair={pair} />
      </td>
    </tr>
  );
});

function formatDiff(diff: string): string {
  if (diff) {
    return `${diff}%`;
  }

  return '-';
}

function PairPrice({ pair }: { pair: ScannerResult }) {
  const previousPrice = useRef<number | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);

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
    <div ref={rowRef}>
      <Price>{Number(pair.price)}</Price>
    </div>
  );
}

function AuditIndicators({ pair }: { pair: ScannerResult }) {
  return (
    <div className="flex gap-1">
      {!pair.contractVerified && <AuditIndicator label="Verified" />}
      {!pair.isMintAuthDisabled && <AuditIndicator label="Mintable" />}
      {!pair.isFreezeAuthDisabled && <AuditIndicator label="Freezable" />}
      {pair.honeyPot && <AuditIndicator label="Honeypot" />}
      {pair.dexPaid && <AuditIndicator label="DexPaid" />}
    </div>
  );
}

function AuditIndicator({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="mb-2">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          className="size-4"
        >
          <circle fill="#104641" cx="8" cy="8" r="8" />
          <path
            fill="#26a69a"
            d="M8 15A7 7 0 118 1 7 7 0 018 15ZM8 16A8 8 0 108 0 8 8 0 008 16ZM10.604 6.146A.5.5 0 0110.604 6.854L7.604 9.854A.5.5 0 016.896 9.854L5.396 8.354A.5.5 0 116.104 7.646L7.25 8.793 9.896 6.146A.5.5 0 0110.604 6.146Z"
          />
        </svg>
      </div>
      <div>{label}</div>
    </div>
  );
}

const iconClassName = 'bg-[rgb(34_38_43)]';
function SocialLinks({ pair }: { pair: ScannerResult }) {
  return (
    <div className="flex items-center gap-2 text-[10px]">
      {pair.telegramLink && (
        <a href={pair.telegramLink} target="_blank" rel="noopener noreferrer">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            className={`size-5 ${iconClassName}`}
          >
            <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8.287 5.906q-1.168.486-4.666 2.01-.567.225-.595.442c-.03.243.275.339.69.47l.175.055c.408.133.958.288 1.243.294q.39.01.868-.32 3.269-2.206 3.374-2.23c.05-.012.12-.026.166.016s.042.12.037.141c-.03.129-1.227 1.241-1.846 1.817-.193.18-.33.307-.358.336a8 8 0 0 1-.188.186c-.38.366-.664.64.015 1.088.327.216.589.393.85.571.284.194.568.387.936.629q.14.092.27.187c.331.236.63.448.997.414.214-.02.435-.22.547-.82.265-1.417.786-4.486.906-5.751a1.4 1.4 0 0 0-.013-.315.34.34 0 0 0-.114-.217.53.53 0 0 0-.31-.093c-.3.005-.763.166-2.984 1.09"></path>
          </svg>
        </a>
      )}
      {pair.discordLink && (
        <a href={pair.discordLink} target="_blank" rel="noopener noreferrer">
          Discord
        </a>
      )}
      {pair.twitterLink && (
        <a href={pair.twitterLink} target="_blank" rel="noopener noreferrer">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 512 512"
            className={`size-5 ${iconClassName}`}
          >
            <path d="M281.7 234.3 382.2 120h-23.8l-87.3 99.2-69.7-99.2H121l105.4 150L121 389.9h23.8L237 285.1l73.6 104.8H391ZM153.4 137.5H190l168.4 235.6h-36.6Z"></path>
          </svg>
        </a>
      )}
      {pair.webLink && (
        <a href={pair.webLink} target="_blank" rel="noopener noreferrer">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            className={`size-3 ${iconClassName}`}
          >
            <path d="M0 8a8 8 0 1 1 16 0A8 8 0 0 1 0 8m7.5-6.923c-.67.204-1.335.82-1.887 1.855A8 8 0 0 0 5.145 4H7.5zM4.09 4a9.3 9.3 0 0 1 .64-1.539 7 7 0 0 1 .597-.933A7.03 7.03 0 0 0 2.255 4zm-.582 3.5c.03-.877.138-1.718.312-2.5H1.674a7 7 0 0 0-.656 2.5zM4.847 5a12.5 12.5 0 0 0-.338 2.5H7.5V5zM8.5 5v2.5h2.99a12.5 12.5 0 0 0-.337-2.5zM4.51 8.5a12.5 12.5 0 0 0 .337 2.5H7.5V8.5zm3.99 0V11h2.653c.187-.765.306-1.608.338-2.5zM5.145 12q.208.58.468 1.068c.552 1.035 1.218 1.65 1.887 1.855V12zm.182 2.472a7 7 0 0 1-.597-.933A9.3 9.3 0 0 1 4.09 12H2.255a7 7 0 0 0 3.072 2.472M3.82 11a13.7 13.7 0 0 1-.312-2.5h-2.49c.062.89.291 1.733.656 2.5zm6.853 3.472A7 7 0 0 0 13.745 12H11.91a9.3 9.3 0 0 1-.64 1.539 7 7 0 0 1-.597.933M8.5 12v2.923c.67-.204 1.335-.82 1.887-1.855q.26-.487.468-1.068zm3.68-1h2.146c.365-.767.594-1.61.656-2.5h-2.49a13.7 13.7 0 0 1-.312 2.5m2.802-3.5a7 7 0 0 0-.656-2.5H12.18c.174.782.282 1.623.312 2.5zM11.27 2.461c.247.464.462.98.64 1.539h1.835a7 7 0 0 0-3.072-2.472c.218.284.418.598.597.933M10.855 4a8 8 0 0 0-.468-1.068C9.835 1.897 9.17 1.282 8.5 1.077V4z"></path>
          </svg>
        </a>
      )}
    </div>
  );
}

function Price({ children }: { children: number }) {
  function toSubscript(num: number): string {
    const map: Record<string, string> = {
      '0': '₀',
      '1': '₁',
      '2': '₂',
      '3': '₃',
      '4': '₄',
      '5': '₅',
      '6': '₆',
      '7': '₇',
      '8': '₈',
      '9': '₉',
    };

    return String(Math.max(0, Math.floor(num)))
      .split('')
      .map((ch) => map[ch] ?? '')
      .join('');
  }

  function formatPrice(value: number): string {
    if (!isFinite(value) || value === 0) {
      return '0';
    }

    // Use special formatting for very small prices
    if (value > 0 && value < 0.001) {
      // Produce a high-precision fixed representation to count leading zeros
      const fixed = value.toFixed(20);
      const parts = fixed.split('.');
      if (parts.length !== 2) {
        return value.toString();
      }

      const fractional = parts[1];
      const zeroMatch = fractional.match(/^0+/);
      const zeroCount = zeroMatch ? zeroMatch[0].length : 0;

      // Extract significant digits after the zeros
      const significant = fractional.slice(zeroCount).replace(/\D/g, '');
      const significantSlice = significant.slice(0, 3) || '0';

      // We print one explicit zero after the decimal, then subscript the rest
      const subscriptCount = Math.max(0, zeroCount - 1);
      const subscript = toSubscript(subscriptCount);

      return `0.0${subscript}${significantSlice}`;
    }

    // Default formatting for other prices
    return value.toLocaleString(undefined, {
      maximumFractionDigits: 6,
    });
  }

  return `$${formatPrice(children)}`;
}
