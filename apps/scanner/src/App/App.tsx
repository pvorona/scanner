import { useMemo, useState } from 'react';
import {
  ChainFilter,
  ExcludeHoneypotsFilter,
  Filters,
  MaxAgeFilter,
  MinLiquidityFilter,
  MinVolumeFilter,
} from './Filters';
import { TokensTable } from './Table';
import {
  NEW_TOKENS_FILTERS,
  TRENDING_TOKENS_FILTERS,
  type GetScannerResultParams,
  type OrderBy,
  type SerdeRankBy,
  type SupportedChainName,
} from './types';
import { FilterableTable } from './FilterableTable';

export function App() {
  return (
    <div className="flex">
      <div className="w-screen shrink-0">
        <FilterableTable initialFilter={TRENDING_TOKENS_FILTERS} />
      </div>
      <div className="w-screen shrink-0">
        <FilterableTable initialFilter={NEW_TOKENS_FILTERS} />
      </div>
    </div>
  );
}
