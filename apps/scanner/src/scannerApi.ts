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
      onCacheEntryAdded: async (
        params: GetScannerResultParams,
        { cacheDataLoaded, cacheEntryRemoved, updateCachedData }
      ) => {
        const data = await cacheDataLoaded;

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

        const removeTickListener = ws.addEventListener('tick', (event) => {
          const nonOutlierSwaps = event.swaps.filter((swap) => !swap.isOutlier);

          if (nonOutlierSwaps.length === 0) {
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

            let volumeIncrease = 0;
            let latestPrice = parseFloat(pair.price);

            for (const swap of nonOutlierSwaps) {
              const isSell = swap.tokenInAddress === pair.token1Address;
              if (isSell) {
                pair.sells = (pair.sells ?? 0) + 1;
              } else {
                pair.buys = (pair.buys ?? 0) + 1;
              }

              pair.txns = (pair.txns ?? 0) + 1;

              const usd =
                Number(swap.priceToken1Usd) * Number(swap.amountToken1);
              if (!Number.isNaN(usd) && Number.isFinite(usd)) {
                volumeIncrease += usd;
              }

              latestPrice = Number(swap.priceToken1Usd);
            }

            const existingVolume = Number(pair.volume ?? 0);
            pair.volume = (existingVolume + volumeIncrease).toString();

            const totalSupply = parseFloat(pair.token1TotalSupplyFormatted);
            const newMarketCap = totalSupply * latestPrice;

            pair.price = latestPrice.toString();
            pair.currentMcap = newMarketCap.toString();
          });
        });

        const removePairStatsListener = ws.addEventListener(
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
              pair.migrationProgress = event.migrationProgress;

              const totalLockedRatio = event.pair.totalLockedRatio;
              const lockedAmount = event.pair.lockedAmount;

              if (totalLockedRatio !== undefined) {
                pair.liquidityLockedRatio = totalLockedRatio;
                const numericRatio = Number(totalLockedRatio);

                if (Number.isFinite(numericRatio)) {
                  pair.liquidityLocked = numericRatio > 0;
                }
              }

              if (lockedAmount !== undefined) {
                pair.liquidityLockedAmount = lockedAmount;
                const numericAmount = Number(lockedAmount);

                if (Number.isFinite(numericAmount) && numericAmount > 0) {
                  pair.liquidityLocked = true;
                }
              }
            });
          }
        );

        const removeScannerPairsListener = ws.addEventListener(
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

        await cacheEntryRemoved;

        unsubscribeScannerFilter();
        unsubscribePairs.forEach((unsubscribe) => unsubscribe());
        unsubscribePairStats.forEach((unsubscribe) => unsubscribe());
        removeTickListener();
        removePairStatsListener();
        removeScannerPairsListener();
      },
    }),
  }),
});

export const { useGetScannerPairsInfiniteQuery } = scannerApi;
