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
      query: ({ queryArg }) => {
        const params = new URLSearchParams();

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
        ws.onMessage((message) => {
          if (message.event === 'tick') {
            const latestNonOutlierSwap = message.data.swaps.findLast(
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
                      pair.pairAddress === message.data.pair.pair &&
                      chainIdToName(pair.chainId) === message.data.pair.chain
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

              return;
            });

            return;
          }

          if (message.event === 'pair-stats') {
            updateCachedData((data) => {
              const pair = (() => {
                for (const page of data.pages) {
                  for (const pair of page.pairs) {
                    if (
                      pair.pairAddress === message.data.pair.pairAddress &&
                      chainIdToName(pair.chainId) === message.data.pair.chain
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

              pair.isMintAuthDisabled =
                message.data.pair.mintAuthorityRenounced;
              pair.isFreezeAuthDisabled =
                message.data.pair.freezeAuthorityRenounced;
              pair.honeyPot = !message.data.pair.token1IsHoneypot;
              pair.contractVerified = message.data.pair.isVerified;
              pair.discordLink = message.data.pair.linkDiscord;
              pair.telegramLink = message.data.pair.linkTelegram;
              pair.twitterLink = message.data.pair.linkTwitter;
              pair.webLink = message.data.pair.linkWebsite;
              pair.dexPaid = message.data.pair.dexPaid;
            });

            return;
          }

          // TODO: Distinguish subscription for different pages
          if (message.event === 'scanner-pairs') {
            if (!shallowEqual(params, message.data.filter)) {
              return;
            }

            updateCachedData((data) => {
              if (!message.data.filter.page) {
                return;
              }

              data.pages[message.data.filter.page].pairs =
                message.data.results.pairs;
            });

            return;
          }
        });

        // TODO
        // unsubscribe();
      },
      onCacheEntryAdded: async (
        params: GetScannerResultParams,
        { cacheDataLoaded, updateCachedData, cacheEntryRemoved }
      ) => {
        await cacheDataLoaded;

        // TODO: Only subscribe to pair once
        // TODO: Only subscribe to visible pairs

        ws.send({
          event: 'scanner-filter',
          data: params,
        });

        await cacheEntryRemoved;

        ws.send({
          event: 'unsubscribe-scanner-filter',
          data: params,
        });
      },
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const { useGetScannerPairsInfiniteQuery } = scannerApi;
