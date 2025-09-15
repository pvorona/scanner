import type { SupportedChainName } from './types';

export function ChainFilter({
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
export function MinVolumeFilter({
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
export function MaxAgeFilter({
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
export function MinLiquidityFilter({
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

export function ExcludeHoneypotsFilter({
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
