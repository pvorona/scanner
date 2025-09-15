// Need to use the React-specific entry point to import createApi
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from './constants';
import { ws } from './WebSocketConnection';
import {
  chainIdToName,
  type GetScannerResultParams,
  type ScannerApiResponse,
} from './App/types';
import { shallowEqual } from 'react-redux';

// Define a service using a base URL and expected endpoints
export const scannerApi = createApi({
  reducerPath: 'scannerApi',
  baseQuery: fetchBaseQuery({ baseUrl: API_BASE_URL }),
  endpoints: (builder) => ({
    getScannerPairs: builder.infiniteQuery<
      ScannerApiResponse,
      GetScannerResultParams,
      number
    >({
      query: ({ queryArg, pageParam }) => {
        const params = new URLSearchParams([['page', pageParam.toString()]]);

        for (const [key, value] of Object.entries(queryArg)) {
          if (value !== null && value !== undefined) {
            params.set(key, value.toString());
          }
        }

        return {
          url: '/scanner',
          headers: {
            'content-type': 'application/json',
          },
          method: 'GET',
          params,
        };
      },
      infiniteQueryOptions: {
        getNextPageParam: (lastPage, pages) => pages.length + 1,
        initialPageParam: 1,
      },
      onQueryStarted(params, { updateCachedData }) {
        const unsubscribeTick = ws.addEventListener('tick', (event) => {
          const latestNonOutlierSwap = event.swaps.findLast(
            (swap) => !swap.isOutlier
          );

          if (!latestNonOutlierSwap) {
            return;
          }

          updateCachedData((data) => {
            const pair = (() => {
              for (const page of data.pages) {
                for (const pair of page.pairs) {
                  if (
                    pair.pairAddress === event.pair.pair &&
                    chainIdToName(pair.chainId) === event.pair.chain
                  ) {
                    return pair;
                  }
                }
              }

              return null;
            })();

            if (!pair) {
              return;
            }

            const totalSupply = parseFloat(pair.token1TotalSupplyFormatted);
            const newPrice = parseFloat(latestNonOutlierSwap.priceToken1Usd);
            const newMarketCap = totalSupply * newPrice;

            pair.price = newPrice.toString();
            pair.currentMcap = newMarketCap.toString();
          });
        });

        const unsubscribePairStats = ws.addEventListener(
          'pair-stats',
          (event) => {
            updateCachedData((data) => {
              const pair = (() => {
                for (const page of data.pages) {
                  for (const pair of page.pairs) {
                    if (
                      pair.pairAddress === event.pair.pairAddress &&
                      chainIdToName(pair.chainId) === event.pair.chain
                    ) {
                      return pair;
                    }
                  }
                }

                return null;
              })();

              if (!pair) {
                return;
              }

              pair.isMintAuthDisabled = event.pair.mintAuthorityRenounced;
              pair.isFreezeAuthDisabled = event.pair.freezeAuthorityRenounced;
              pair.honeyPot = event.pair.token1IsHoneypot;
              pair.contractVerified = event.pair.isVerified;
              pair.discordLink = event.pair.linkDiscord;
              pair.telegramLink = event.pair.linkTelegram;
              pair.twitterLink = event.pair.linkTwitter;
              pair.webLink = event.pair.linkWebsite;
              pair.dexPaid = event.pair.dexPaid;
            });
          }
        );

        const unsubscribeScannerPairs = ws.addEventListener(
          'scanner-pairs',
          (event) => {
            if (!shallowEqual(params, event.filter)) {
              return;
            }

            updateCachedData((data) => {
              if (!event.filter.page) {
                return;
              }

              data.pages[event.filter.page].pairs = event.results.pairs;
            });
          }
        );

        // TODO: Unsubscribe from all subscriptions
        // unsubscribe();
      },
      onCacheEntryAdded: async (
        params: GetScannerResultParams,
        { cacheDataLoaded, cacheEntryRemoved }
      ) => {
        const data = await cacheDataLoaded;

        // TODO: Only subscribe to pair once
        // TODO: Only subscribe to visible pairs

        const unsubscribeScannerFilter = ws.subscribeScannerFilter(params);
        const unsubscribePairs = data.data.pages
          .flatMap((page) => page.pairs)
          .map((pair) =>
            ws.subscribePair({
              pair: pair.pairAddress,
              token: pair.token1Address,
              chain: chainIdToName(pair.chainId),
            })
          );
        const unsubscribePairStats = data.data.pages
          .flatMap((page) => page.pairs)
          .map((pair) =>
            ws.subscribePairStats({
              pair: pair.pairAddress,
              token: pair.token1Address,
              chain: chainIdToName(pair.chainId),
            })
          );

        await cacheEntryRemoved;

        unsubscribeScannerFilter();
        unsubscribePairs.forEach((unsubscribe) => unsubscribe());
        unsubscribePairStats.forEach((unsubscribe) => unsubscribe());
      },
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const { useGetScannerPairsInfiniteQuery } = scannerApi;
