import {
  chainIdToName,
  type GetScannerResultParams,
  type ScannerApiResponse,
  type ScannerResult,
  type SerdeRankBy,
  type OrderBy,
} from './types';
import {
  memo,
  useEffect,
  useRef,
  forwardRef,
  useCallback,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { animateOnce } from './animateOnce';
import { formatTimeSince } from './formatTimeSince';
import { useGetScannerPairsInfiniteQuery } from '../scannerApi';
import { TableVirtuoso } from 'react-virtuoso';
import { SortDirectionIcon } from './SortDirectionIcon';
import { useStateRef } from './useStateRef';
import { Skeleton } from './Skeleton';
import clsx from 'clsx';

function SortableHeader({
  label,
  className,
  onSortChange,
  justify = 'end',
  sort,
}: {
  label: string;
  className: string;
  justify?: 'start' | 'end' | 'center';
  sort: null | OrderBy;
  onSortChange: (order: OrderBy) => void;
}) {
  const nextOrder: OrderBy = (() => {
    if (sort === null) {
      return 'desc';
    }

    if (sort === 'asc') {
      return 'desc';
    }

    return 'asc';
  })();

  const justifyClass =
    justify === 'start'
      ? 'justify-start'
      : justify === 'center'
      ? 'justify-center'
      : 'justify-end';

  return (
    <th
      className={`${className} cursor-pointer`}
      onClick={() => onSortChange(nextOrder)}
      aria-sort={
        sort === null ? 'none' : sort === 'asc' ? 'ascending' : 'descending'
      }
    >
      <span className={`inline-flex w-full ${justifyClass}`}>
        <span
          className={`inline-flex items-center gap-1 select-none ${
            sort !== null ? 'text-white' : ''
          }`}
        >
          <span>{label}</span>
          {sort !== null && <SortDirectionIcon orderBy={sort} />}
        </span>
      </span>
    </th>
  );
}

function TableHeader({
  sort,
  onSortChange,
}: {
  sort: { rankBy: SerdeRankBy; orderBy: OrderBy };
  onSortChange: (sort: { rankBy: SerdeRankBy; orderBy: OrderBy }) => void;
}) {
  return (
    <tr className="bg-[#0b1c22] text-left text-[11px] uppercase tracking-wide text-gray-300">
      <th className="px-2.5 py-2 shadow-[1px_0_0_0] shadow-[#1b2a2f] w-[18%] text-white">
        Token
      </th>
      <th className="px-2.5 py-2 w-[100px] text-right">Price</th>
      <SortableHeader
        label="Age"
        className="px-2.5 py-2 w-[65px] text-right"
        sort={sort.rankBy === 'age' ? sort.orderBy : null}
        onSortChange={(orderBy) => onSortChange({ rankBy: 'age', orderBy })}
      />
      <SortableHeader
        label="Volume"
        className="px-2.5 py-2 w-[100px] text-right"
        sort={sort.rankBy === 'volume' ? sort.orderBy : null}
        onSortChange={(orderBy) => onSortChange({ rankBy: 'volume', orderBy })}
      />
      <SortableHeader
        label="Transactions"
        className="px-2.5 py-2 w-[130px] text-right"
        sort={sort.rankBy === 'txns' ? sort.orderBy : null}
        onSortChange={(orderBy) => onSortChange({ rankBy: 'txns', orderBy })}
      />
      <SortableHeader
        label="Cap"
        className="px-2.5 py-2 w-[90px] text-right"
        sort={sort.rankBy === 'mcap' ? sort.orderBy : null}
        onSortChange={(orderBy) => onSortChange({ rankBy: 'mcap', orderBy })}
      />
      <SortableHeader
        label="Liquidity"
        className="px-2.5 py-2 w-[90px] text-right"
        sort={sort.rankBy === 'liquidity' ? sort.orderBy : null}
        onSortChange={(orderBy) =>
          onSortChange({ rankBy: 'liquidity', orderBy })
        }
      />
      <SortableHeader
        label="5m"
        className="px-2.5 py-2 w-[80px] text-right"
        sort={sort.rankBy === 'price5M' ? sort.orderBy : null}
        onSortChange={(orderBy) => onSortChange({ rankBy: 'price5M', orderBy })}
      />
      <SortableHeader
        label="1h"
        className="px-2.5 py-2 w-[80px] text-right"
        sort={sort.rankBy === 'price1H' ? sort.orderBy : null}
        onSortChange={(orderBy) => onSortChange({ rankBy: 'price1H', orderBy })}
      />
      <SortableHeader
        label="6h"
        className="px-2.5 py-2 w-[80px] text-right"
        sort={sort.rankBy === 'price6H' ? sort.orderBy : null}
        onSortChange={(orderBy) => onSortChange({ rankBy: 'price6H', orderBy })}
      />
      <SortableHeader
        label="24h"
        className="px-2.5 py-2 w-[80px] text-right"
        sort={sort.rankBy === 'price24H' ? sort.orderBy : null}
        onSortChange={(orderBy) =>
          onSortChange({ rankBy: 'price24H', orderBy })
        }
      />
      <th className="px-2.5 py-2 w-auto text-center">Audit</th>
    </tr>
  );
}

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

// Compact number formatter without fractional digits for diff display (e.g., 1K, 4M)
const diffCompactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  compactDisplay: 'short',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

// Shared classes for table layout
const rowClass =
  'group even:bg-[#121417] odd:bg-black hover:bg-[#0b1c22] text-gray-300 font-mono text-right text-xs divide-x divide-[#1b2a2f] shadow-[0_1px_0_0] shadow-[#1b2a2f] h-[46px] align-middle';
const skeletonRowClass =
  'even:bg-[#121417] odd:bg-black text-gray-300 font-mono text-right text-xs divide-x divide-[#1b2a2f] shadow-[0_1px_0_0] shadow-[#1b2a2f] h-[54px] align-middle';
const tdClass = {
  token:
    'px-2.5 py-2 shadow-[1px_0_0_0] shadow-[#1b2a2f] w-[18%] overflow-hidden text-left font-sans',
  price: 'px-2.5 py-1 truncate w-[100px] text-white align-middle',
  age: 'px-2.5 py-1 truncate w-[65px] text-white align-middle',
  volume: 'px-2.5 py-1 truncate w-[100px] align-middle',
  txns: 'px-2.5 py-1 truncate w-[130px] align-middle',
  cap: 'px-2.5 py-1 truncate w-[90px] text-white align-middle',
  liq: 'px-2.5 py-1 truncate w-[90px] text-white align-middle',
  m5: 'px-2.5 py-1 truncate w-[80px] leading-[46px] align-middle',
  h1: 'px-2.5 py-1 truncate w-[80px] leading-[46px] align-middle',
  h6: 'px-2.5 py-1 truncate w-[80px] leading-[46px] align-middle',
  h24: 'px-2.5 py-1 truncate w-[80px] leading-[46px] align-middle',
  audit: 'px-2.5 py-1 w-auto align-middle',
} as const;

export function TokensTable({
  filter,
  sort,
  onSortChange,
}: {
  filter: GetScannerResultParams;
  sort: { rankBy: SerdeRankBy; orderBy: OrderBy };
  onSortChange: (sort: { rankBy: SerdeRankBy; orderBy: OrderBy }) => void;
}) {
  const query = useGetScannerPairsInfiniteQuery(filter);

  const handleOnScrolledToBottom = useCallback(() => {
    if (query.isFetchingNextPage || !query.hasNextPage) {
      return;
    }

    query.fetchNextPage();
  }, [query]);

  return (
    <>
      {(() => {
        if (query.isLoading) {
          return <TableSkeleton sort={sort} onSortChange={onSortChange} />;
        }

        if (query.isError) {
          console.error(query.error);

          return (
            <div className="w-full h-full flex items-center justify-center p-6">
              <div className="max-w-md w-full text-center bg-[#0b1c22] border border-[#1b2a2f] rounded-lg p-5 shadow-[0_0_0_1px_#1b2a2f_inset]">
                <div className="mx-auto mb-3 inline-flex items-center justify-center size-10 rounded-full bg-[#2a1212] text-[#ef5350]">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 16 16"
                    className="size-5 fill-current"
                  >
                    <path d="M7.022 1.566a1.5 1.5 0 0 1 1.956 0l6.54 5.777c.978.864.365 2.432-.978 2.432H1.46c-1.343 0-1.956-1.568-.978-2.432zM8 5.5a.75.75 0 0 0-.75.75v2.5a.75.75 0 0 0 1.5 0V6.25A.75.75 0 0 0 8 5.5m0 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2" />
                  </svg>
                </div>
                <h2 className="text-white text-sm font-semibold mb-1">
                  We couldn't load tokens
                </h2>
                <p className="text-[13px] text-gray-300 mb-3">
                  There was a problem reaching the server. Please try again.
                </p>
                <button
                  type="button"
                  onClick={() => query.refetch()}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-[#26a69a] text-black text-sm font-medium hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-[#26a69a]/60"
                >
                  Try again
                </button>
              </div>
            </div>
          );
        }

        if (!query.data) {
          return <div>No data</div>;
        }

        return (
          <Table
            isLoading={query.isFetching}
            pages={query.data.pages}
            onScrolledToBottom={handleOnScrolledToBottom}
            sort={sort}
            onSortChange={onSortChange}
          />
        );
      })()}
    </>
  );
}

const TableRowWrapper = memo(
  forwardRef<
    HTMLTableRowElement,
    React.ComponentProps<'tr'> & { item?: unknown; context?: unknown }
  >(function Row({ children, item: _item, context: _context, ...rest }, ref) {
    return (
      <tr ref={ref} {...rest} className={rowClass}>
        {children}
      </tr>
    );
  })
);

const TableWrapper = memo(
  forwardRef<HTMLTableElement, { children?: ReactNode }>(function Table(
    { children, ...rest },
    ref
  ) {
    return (
      <table className="w-full table-fixed" ref={ref} {...rest}>
        {children}
      </table>
    );
  })
);

function Table({
  isLoading,
  pages,
  onScrolledToBottom,
  sort,
  onSortChange,
}: {
  isLoading: boolean;
  pages: readonly ScannerApiResponse[];
  onScrolledToBottom: () => void;
  sort: { rankBy: SerdeRankBy; orderBy: OrderBy };
  onSortChange: (sort: { rankBy: SerdeRankBy; orderBy: OrderBy }) => void;
}) {
  const data = useMemo(() => {
    const result = [];

    for (const page of pages) {
      for (const pair of page.pairs) {
        result.push({
          type: 'pair',
          pair,
        } as const);
      }
    }

    result.push({
      type: 'footer',
    } as const);

    return result;
  }, [pages]);

  return (
    <div
      className={clsx(
        'w-full overflow-x-auto h-full',
        isLoading && 'opacity-30',
        !isLoading && 'transition-opacity duration-300'
      )}
    >
      <TableVirtuoso
        data={data}
        fixedHeaderContent={() => (
          <TableHeader sort={sort} onSortChange={onSortChange} />
        )}
        itemContent={(index, item) => {
          if (item.type === 'pair') {
            return <TableRowContent pair={item.pair} />;
          }

          if (item.type === 'footer') {
            return <TableFooter onScrolledToBottom={onScrolledToBottom} />;
          }

          throw new Error(`Unknown item type: ${item}`);
        }}
        components={{
          TableRow: TableRowWrapper,
          Table: TableWrapper,
        }}
      />
    </div>
  );
}

function TableSkeleton({
  sort,
  onSortChange,
}: {
  sort: { rankBy: SerdeRankBy; orderBy: OrderBy };
  onSortChange: (sort: { rankBy: SerdeRankBy; orderBy: OrderBy }) => void;
}) {
  return (
    <div className="w-full overflow-x-auto h-full">
      <table className="w-full table-fixed">
        <thead>
          <TableHeader sort={sort} onSortChange={onSortChange} />
        </thead>
        <tbody>
          {Array.from({ length: 30 }).map((_, rowIndex) => (
            <tr key={rowIndex} className={skeletonRowClass}>
              {/* Token */}
              <td className={tdClass.token}>
                <Skeleton className="h-3.5 w-24 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* Price */}
              <td className={tdClass.price}>
                <Skeleton className="h-3.5 w-14 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* Age */}
              <td className={tdClass.age}>
                <Skeleton className="h-3.5 w-10 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* Volume */}
              <td className={tdClass.volume}>
                <Skeleton className="h-3.5 w-16 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* Transactions */}
              <td className={tdClass.txns}>
                <Skeleton className="h-3.5 w-20 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* Cap */}
              <td className={tdClass.cap}>
                <Skeleton className="h-3.5 w-16 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* Liquidity */}
              <td className={tdClass.liq}>
                <Skeleton className="h-3.5 w-16 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* 5m */}
              <td className={tdClass.m5}>
                <Skeleton className="h-3.5 w-12 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* 1h */}
              <td className={tdClass.h1}>
                <Skeleton className="h-3.5 w-12 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* 6h */}
              <td className={tdClass.h6}>
                <Skeleton className="h-3.5 w-12 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* 24h */}
              <td className={tdClass.h24}>
                <Skeleton className="h-3.5 w-12 rounded bg-[rgb(34_38_43)]" />
              </td>
              {/* Audit */}
              <td className={`${tdClass.audit} text-center`}>
                <div className="flex items-center justify-center gap-3">
                  <Skeleton className="h-4 w-4 rounded-full bg-[rgb(34_38_43)]" />
                  <Skeleton className="h-4 w-4 rounded-full bg-[rgb(34_38_43)]" />
                  <Skeleton className="h-4 w-4 rounded-full bg-[rgb(34_38_43)]" />
                  <Skeleton className="h-4 w-4 rounded-full bg-[rgb(34_38_43)]" />
                  <Skeleton className="h-4 w-4 rounded-full bg-[rgb(34_38_43)]" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableFooter({
  onScrolledToBottom,
}: {
  onScrolledToBottom: () => void;
}) {
  const [ref, setRef] = useState<HTMLTableCellElement | null>(null);
  const onScrolledToBottomRef = useStateRef(onScrolledToBottom);

  useEffect(() => {
    if (ref === null) {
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
      {
        rootMargin: '100%',
      }
    );

    observer.observe(ref);

    return () => {
      observer.disconnect();
    };
  }, [onScrolledToBottomRef, ref]);

  return <td ref={setRef} />;
}

const TableRowContent = memo(function TableRow({
  pair,
}: {
  pair: ScannerResult;
}) {
  return (
    <>
      <td
        className={`${tdClass.token} group-even:bg-[#121417] group-odd:bg-black group-hover:bg-[#0b1c22]`}
      >
        <div className="flex items-center gap-2 whitespace-nowrap overflow-hidden">
          <span className="truncate max-w-[96px]">
            {pair.token0Symbol}/{pair.token1Symbol}
          </span>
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
          <SocialLinks pair={pair} />
          {/* TODO */}
          {/* <div>
            {pair.routerAddress} {pair.virtualRouterType}
          </div> */}
        </div>
      </td>
      <td className={tdClass.price}>
        <PairPrice pair={pair} />
      </td>
      <td className={tdClass.age}>{formatTimeSince(pair.age)}</td>
      <td className={tdClass.volume}>
        {currencyFormatter.format(Number(pair.volume))}
      </td>
      <td className={tdClass.txns}>
        <span className="text-[#26a69a]">
          {numberFormatter.format(pair.buys ?? 0)}
        </span>
        <span className="mx-0.5">/</span>
        <span className="text-[#ef5350]">
          {numberFormatter.format(pair.sells ?? 0)}
        </span>
      </td>
      <td className={tdClass.cap}>
        {currencyFormatter.format(
          Number(
            (() => {
              if (Number(pair.currentMcap) > 0) return pair.currentMcap;
              if (Number(pair.initialMcap) > 0) return pair.initialMcap;
              if (Number(pair.pairMcapUsd) > 0) return pair.pairMcapUsd;
              if (Number(pair.pairMcapUsdInitial) > 0)
                return pair.pairMcapUsdInitial;
              return 0;
            })()
          )
        )}
      </td>
      <td className={tdClass.liq}>
        {currencyFormatter.format(Number(pair.liquidity))}
      </td>
      <td className={tdClass.m5}>
        <Diff>{pair.diff5M}</Diff>
      </td>
      <td className={tdClass.h1}>
        <Diff>{pair.diff1H}</Diff>
      </td>
      <td className={tdClass.h6}>
        <Diff>{pair.diff6H}</Diff>
      </td>
      <td className={tdClass.h24}>
        <Diff>{pair.diff24H}</Diff>
      </td>
      <td className={tdClass.audit}>
        <AuditIndicators pair={pair} />
      </td>
    </>
  );
});

function getDiffDisplay(raw: string): { text: string; className: string } {
  if (raw === '') {
    return { text: '-', className: 'text-gray-400' };
  }

  const numeric = Number(raw);
  if (!isFinite(numeric)) {
    return { text: '-', className: 'text-gray-400' };
  }

  const absValue = Math.abs(numeric);
  const isPositive = numeric > 0;
  const isNegative = numeric < 0;

  const className = isPositive
    ? 'text-[#26a69a]'
    : isNegative
    ? 'text-[#ef5350]'
    : 'text-[rgb(114_121_131/var(--tw-text-opacity))]';

  if (absValue >= 1000) {
    const sign = isPositive ? '+' : isNegative ? '-' : '';
    return {
      text: `${sign}${diffCompactFormatter.format(absValue)}`,
      className,
    };
  }

  // When diff > 10, render without decimal places
  if (numeric > 10) {
    return {
      text: `${numeric.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })}%`,
      className,
    };
  }

  return { text: `${numeric}%`, className };
}

function Diff({ children }: { children: string }) {
  const { text, className } = getDiffDisplay(children);
  return <span className={className}>{text}</span>;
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
    <div className="flex items-center justify-center gap-2 whitespace-nowrap overflow-hidden">
      <AuditIndicator
        label="Verified"
        available={Boolean(pair.contractVerified)}
      />
      <AuditIndicator
        label="Mintable"
        available={Boolean(!pair.isMintAuthDisabled)}
      />
      <AuditIndicator
        label="Freezable"
        available={Boolean(!pair.isFreezeAuthDisabled)}
      />
      <AuditIndicator label="Honeypot" available={Boolean(pair.honeyPot)} />
      <AuditIndicator label="DexPaid" available={Boolean(pair.dexPaid)} />
    </div>
  );
}

function AuditIndicator({
  label,
  available,
}: {
  label: string;
  available: boolean;
}) {
  const circleFill = available ? '#104641' : '#1f2a30';
  const pathFill = available ? '#26a69a' : '#6b7280';

  return (
    <div className="flex flex-col items-center">
      <div className="mb-2">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          className="size-4"
        >
          <title>{label}</title>
          <circle fill={circleFill} cx="8" cy="8" r="8" />
          <path
            fill={pathFill}
            d="M8 15A7 7 0 118 1 7 7 0 018 15ZM8 16A8 8 0 108 0 8 8 0 008 16ZM10.604 6.146A.5.5 0 0110.604 6.854L7.604 9.854A.5.5 0 016.896 9.854L5.396 8.354A.5.5 0 116.104 7.646L7.25 8.793 9.896 6.146A.5.5 0 0110.604 6.146Z"
          />
        </svg>
      </div>
      <div className={available ? undefined : 'text-gray-400'}>{label}</div>
    </div>
  );
}

const iconClassName =
  'fill-current text-gray-200 bg-[rgb(34_38_43)] rounded-full';
function SocialLinks({ pair }: { pair: ScannerResult }) {
  return (
    <div className="flex items-center gap-2 text-[10px]">
      {pair.telegramLink && (
        <a href={pair.telegramLink} target="_blank" rel="noopener noreferrer">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            className="size-4 fill-current text-gray-200"
          >
            <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0M8.287 5.906q-1.168.486-4.666 2.01-.567.225-.595.442c-.03.243.275.339.69.47l.175.055c.408.133.958.288 1.243.294q.39.01.868-.32 3.269-2.206 3.374-2.23c.05-.012.12-.026.166.016s.042.12.037.141c-.03.129-1.227 1.241-1.846 1.817-.193.18-.33.307-.358.336a8 8 0 0 1-.188.186c-.38.366-.664.64.015 1.088.327.216.589.393.85.571.284.194.568.387.936.629q.14.092.27.187c.331.236.63.448.997.414.214-.02.435-.22.547-.82.265-1.417.786-4.486.906-5.751a1.4 1.4 0 0 0-.013-.315.34.34 0 0 0-.114-.217.53.53 0 0 0-.31-.093c-.3.005-.763.166-2.984 1.09"></path>
          </svg>
        </a>
      )}
      {pair.discordLink && (
        <a href={pair.discordLink} target="_blank" rel="noopener noreferrer">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 16 16"
            className="size-5 fill-current text-gray-200"
          >
            <path d="M13.545 2.907a13.227 13.227 0 0 0-3.257-1.011.05.05 0 0 0-.052.025c-.141.25-.297.577-.406.833a12.19 12.19 0 0 0-3.658 0 8.258 8.258 0 0 0-.412-.833.051.051 0 0 0-.052-.025c-1.12.198-2.22.57-3.257 1.011a.041.041 0 0 0-.021.018C.356 6.024-.213 9.047.066 12.032a.07.07 0 0 0 .028.048 13.276 13.276 0 0 0 3.995 2.02.05.05 0 0 0 .056-.019c.308-.42.582-.863.818-1.329a.05.05 0 0 0-.01-.059 8.875 8.875 0 0 1-1.248-.595.05.05 0 0 1-.005-.083c.084-.063.168-.129.248-.195a.05.05 0 0 1 .051-.007c2.619 1.196 5.454 1.196 8.041 0a.05.05 0 0 1 .053.007c.08.066.164.132.248.195a.05.05 0 0 1-.004.083c-.4.234-.82.428-1.249.595a.05.05 0 0 0-.01.059c.236.466.51.909.819 1.329a.05.05 0 0 0 .056.019 13.235 13.235 0 0 0 3.995-2.02.05.05 0 0 0 .028-.048c.334-3.451-.559-6.449-2.366-9.107a.034.034 0 0 0-.02-.019Zm-8.198 7.307c-.789 0-1.438-.724-1.438-1.612 0-.889.637-1.613 1.438-1.613.807 0 1.45.73 1.438 1.613 0 .888-.637 1.612-1.438 1.612Zm5.316 0c-.788 0-1.438-.724-1.438-1.612 0-.889.637-1.613 1.438-1.613.807 0 1.451.73 1.438 1.613 0 .888-.631 1.612-1.438 1.612Z" />
          </svg>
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
            className={`size-4 ${iconClassName}`}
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

    if (Math.abs(value) >= 1000) {
      return numberFormatter.format(value);
    }

    // For prices between 1 and 1000, render exactly 2 decimal digits
    if (value > 1 && value < 1000) {
      return value.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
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
