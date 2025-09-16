import {
  ALL_CHAINS_VALUE,
  ALL_VOLUMES_VALUE,
  ALL_AGES_VALUE,
  ALL_LIQUIDITIES_VALUE,
} from '../constants';
import { useId } from 'react';
import type { SupportedChainName } from './types';

export function Filters({
  chain,
  minVolume,
  maxAge,
  minLiquidity,
  excludeHoneypots,
  onChainChange,
  onMinVolumeChange,
  onMaxAgeChange,
  onMinLiquidityChange,
  onExcludeHoneypotsChange,
}: {
  chain: SupportedChainName | null;
  minVolume: number | null;
  maxAge: number | null;
  minLiquidity: number | null;
  excludeHoneypots: boolean;
  onChainChange: (chain: SupportedChainName | null) => void;
  onMinVolumeChange: (minVolume: number | null) => void;
  onMaxAgeChange: (maxAge: number | null) => void;
  onMinLiquidityChange: (minLiquidity: number | null) => void;
  onExcludeHoneypotsChange: (excludeHoneypots: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4 px-2.5 py-2 text-[11px] uppercase tracking-wide text-gray-300">
      <ChainFilter chain={chain} onChainChange={onChainChange} />
      <MinVolumeFilter
        minVolume={minVolume}
        onMinVolumeChange={onMinVolumeChange}
      />
      <MaxAgeFilter maxAge={maxAge} onMaxAgeChange={onMaxAgeChange} />
      <MinLiquidityFilter
        minLiquidity={minLiquidity}
        onMinLiquidityChange={onMinLiquidityChange}
      />
      <ExcludeHoneypotsFilter
        excludeHoneypots={excludeHoneypots}
        onExcludeHoneypotsChange={onExcludeHoneypotsChange}
      />
    </div>
  );
}

export function ChainFilter({
  chain,
  onChainChange,
}: {
  chain: SupportedChainName | null;
  onChainChange: (chain: SupportedChainName | null) => void;
}) {
  const groupName = useId();
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-300">Chain</span>
      <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-black/40 text-gray-200 border border-[#1b2a2f] has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-500 has-[:focus-visible]:ring-offset-0">
        <input
          type="radio"
          name={groupName}
          className="accent-teal-500 focus-visible:outline-none focus-visible:ring-0"
          checked={chain === ALL_CHAINS_VALUE}
          onChange={() => onChainChange(ALL_CHAINS_VALUE)}
        />
        <span className="normal-case tracking-normal text-xs">All</span>
      </label>
      <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-black/40 text-gray-200 border border-[#1b2a2f] has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-500 has-[:focus-visible]:ring-offset-0">
        <input
          type="radio"
          name={groupName}
          value="ETH"
          className="accent-teal-500 focus-visible:outline-none focus-visible:ring-0"
          checked={chain === 'ETH'}
          onChange={() => onChainChange('ETH')}
        />
        <span className="normal-case tracking-normal text-xs">ETH</span>
      </label>
      <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-black/40 text-gray-200 border border-[#1b2a2f] has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-500 has-[:focus-visible]:ring-offset-0">
        <input
          type="radio"
          name={groupName}
          value="SOL"
          className="accent-teal-500 focus-visible:outline-none focus-visible:ring-0"
          checked={chain === 'SOL'}
          onChange={() => onChainChange('SOL')}
        />
        <span className="normal-case tracking-normal text-xs">SOL</span>
      </label>
      <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-black/40 text-gray-200 border border-[#1b2a2f] has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-500 has-[:focus-visible]:ring-offset-0">
        <input
          type="radio"
          name={groupName}
          value="BASE"
          className="accent-teal-500 focus-visible:outline-none focus-visible:ring-0"
          checked={chain === 'BASE'}
          onChange={() => onChainChange('BASE')}
        />
        <span className="normal-case tracking-normal text-xs">BASE</span>
      </label>
      <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-black/40 text-gray-200 border border-[#1b2a2f] has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-500 has-[:focus-visible]:ring-offset-0">
        <input
          type="radio"
          name={groupName}
          value="BSC"
          className="accent-teal-500 focus-visible:outline-none focus-visible:ring-0"
          checked={chain === 'BSC'}
          onChange={() => onChainChange('BSC')}
        />
        <span className="normal-case tracking-normal text-xs">BSC</span>
      </label>
    </div>
  );
}

export function MinVolumeFilter({
  minVolume,
  onMinVolumeChange,
}: {
  minVolume: number | null;
  onMinVolumeChange: (minVolume: number | null) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-gray-300">
      <span>Min Volume</span>
      <div className="relative">
        <select
          className="appearance-none bg-black/40 text-gray-200 border border-[#1b2a2f] rounded px-2 pr-5 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-0 focus-visible:border-teal-500"
          value={minVolume ?? ALL_VOLUMES_VALUE ?? ''}
          onChange={(event) =>
            onMinVolumeChange(
              event.target.value === ALL_VOLUMES_VALUE
                ? null
                : Number(event.target.value)
            )
          }
        >
          <option value={ALL_VOLUMES_VALUE ?? ''}>All</option>
          <option value={1000}>$1k</option>
          <option value={5000}>$5k</option>
          <option value={10000}>$10k</option>
          <option value={50000}>$50k</option>
          <option value={100000}>$100k</option>
          <option value={250000}>$250k</option>
          <option value={500000}>$500k</option>
          <option value={1000000}>$1M</option>
        </select>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3 text-gray-300"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </label>
  );
}

export function MaxAgeFilter({
  maxAge,
  onMaxAgeChange,
}: {
  maxAge: number | null;
  onMaxAgeChange: (maxAge: number | null) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-gray-300">
      <span>Max Age</span>
      <div className="relative">
        <select
          className="appearance-none bg-black/40 text-gray-200 border border-[#1b2a2f] rounded px-2 pr-5 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-0 focus-visible:border-teal-500"
          value={maxAge ?? ALL_AGES_VALUE ?? ''}
          onChange={(event) =>
            onMaxAgeChange(
              event.target.value === ALL_AGES_VALUE
                ? null
                : Number(event.target.value)
            )
          }
        >
          <option value={ALL_AGES_VALUE ?? ''}>All</option>
          <option value={1 * 60 * 60}>1 hour</option>
          <option value={3 * 60 * 60}>3 hours</option>
          <option value={6 * 60 * 60}>6 hours</option>
          <option value={12 * 60 * 60}>12 hours</option>
          <option value={24 * 60 * 60}>24 hours</option>
          <option value={3 * 24 * 60 * 60}>3 days</option>
          <option value={7 * 24 * 60 * 60}>7 days</option>
        </select>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3 text-gray-300"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </label>
  );
}

export function MinLiquidityFilter({
  minLiquidity,
  onMinLiquidityChange,
}: {
  minLiquidity: number | null;
  onMinLiquidityChange: (minLiquidity: number | null) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-gray-300">
      <span>Min Liquidity</span>
      <div className="relative">
        <select
          className="appearance-none bg-black/40 text-gray-200 border border-[#1b2a2f] rounded px-2 pr-5 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-0 focus-visible:border-teal-500"
          value={minLiquidity ?? ALL_LIQUIDITIES_VALUE ?? ''}
          onChange={(event) =>
            onMinLiquidityChange(
              event.target.value === ALL_LIQUIDITIES_VALUE
                ? null
                : Number(event.target.value)
            )
          }
        >
          <option value={ALL_LIQUIDITIES_VALUE ?? ''}>All</option>
          <option value={1000}>$1k</option>
          <option value={5000}>$5k</option>
          <option value={10000}>$10k</option>
          <option value={50000}>$50k</option>
          <option value={100000}>$100k</option>
          <option value={250000}>$250k</option>
          <option value={500000}>$500k</option>
          <option value={1000000}>$1M</option>
        </select>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3 text-gray-300"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </label>
  );
}

export function ExcludeHoneypotsFilter({
  excludeHoneypots,
  onExcludeHoneypotsChange,
}: {
  excludeHoneypots: boolean;
  onExcludeHoneypotsChange: (excludeHoneypots: boolean) => void;
}) {
  return (
    <div className="flex items-center">
      <label className="inline-flex items-center gap-2 text-gray-300 px-2 py-1 rounded bg-black/40 border border-[#1b2a2f] has-[:focus-visible]:outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-500 has-[:focus-visible]:ring-offset-0">
        <input
          type="checkbox"
          className="accent-teal-500 focus-visible:outline-none focus-visible:ring-0"
          checked={excludeHoneypots}
          onChange={() => onExcludeHoneypotsChange(!excludeHoneypots)}
        />
        <span className="normal-case tracking-normal text-xs">
          Exclude Honeypots
        </span>
      </label>
    </div>
  );
}
