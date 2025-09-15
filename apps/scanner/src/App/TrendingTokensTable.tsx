import { useQuery } from '@tanstack/react-query';
import { chainIdToName, TRENDING_TOKENS_FILTERS } from './types';
import { getScanner } from './api';

export function TrendingTokensTable() {
  const query = useQuery({
    queryKey: ['trending-tokens'],
    queryFn: () => getScanner(TRENDING_TOKENS_FILTERS),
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
            <th>TODO Audit indicators (verified, mintable, etc.)</th>
            {/* TODO */}
            <th>TODO Social links indicators</th>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
