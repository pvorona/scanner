import { useMemo, useState } from 'react';
import {
  ChainFilter,
  ExcludeHoneypotsFilter,
  Filters,
  MaxAgeFilter,
  MinLiquidityFilter,
  MinVolumeFilter,
} from './Filters';
import { TokensTable } from './TokensTable';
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
      <FilterableTable initialFilter={TRENDING_TOKENS_FILTERS} />
      <FilterableTable initialFilter={NEW_TOKENS_FILTERS} />
    </div>
  );
}
