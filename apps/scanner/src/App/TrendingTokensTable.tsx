import { useQuery } from '@tanstack/react-query';
import { API_BASE_URL } from './constants';
import {
  chainIdToName,
  GetScannerResultParams,
  TRENDING_TOKENS_FILTERS,
  type ScannerApiResponse,
} from './types';

async function listTrendingTokens(input: GetScannerResultParams) {
  const response = await fetch(`${API_BASE_URL}/scanner`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    // body: JSON.stringify(input),
  });

  return response.json() as Promise<ScannerApiResponse>;
}

export function TrendingTokensTable() {
  const query = useQuery({
    queryKey: ['trending-tokens'],
    queryFn: () => listTrendingTokens(TRENDING_TOKENS_FILTERS),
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
            {/* TODO */}
            <th>TODO Market Cap (see Market Cap Calculation section below)</th>
            {/* <th>Volume (24h)</th> */}
            <th>{pair.volume}</th>
            {/* <th>Price Change (5m, 1h, 6h, 24h)</th> */}
            <th>
              {pair.diff5M}, {pair.diff1H}, {pair.diff6H}, {pair.diff24H}
            </th>
            {/* <th>Age</th> */}
            <th>{pair.age}</th>
            {/* <th>Buys/Sells count</th> */}
            <th>
              {pair.buys}/{pair.sells}
            </th>
            {/* <th>Liquidity</th> */}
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
