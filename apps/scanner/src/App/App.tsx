import { NEW_TOKENS_FILTERS, TRENDING_TOKENS_FILTERS } from './types';
import { FilterableTable } from './FilterableTable';

export function App() {
  return (
    <div className="flex h-full">
      <div className="w-screen shrink-0">
        <FilterableTable initialFilter={TRENDING_TOKENS_FILTERS} />
      </div>
      <div className="w-screen shrink-0">
        <FilterableTable initialFilter={NEW_TOKENS_FILTERS} />
      </div>
    </div>
  );
}
