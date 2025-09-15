### Build the Scanner Tables Component

- [ ] Create component with two side-by-side tables
- [ ] Implement infinite scroll/virtualization for >1000 rows throughput
- [ ] Trending Tokens: default sort by volume; allow sorting by any column
- [ ] New Tokens: sort by age (newest first)

### Data Model & Columns

- [x] Define `TokenData` structure per spec (ids, addresses, chain, exchange, price, volume, mcap, priceChangePcs, transactions, audit, tokenCreatedTimestamp, liquidity)
- [x] Render essential columns: Name/Symbol (+ chain), Exchange, Price (USD), Market Cap, Volume (24h), Price Change (5m/1h/6h/24h), Age, Buys/Sells, Liquidity
- [x] Render optional indicators: Audit flags (verified, mintable, etc.), Social links

### REST API Integration

- [x] Call `GET /scanner` with `GetScannerResultParams`
- [x] Parse response using `ScannerApiResponse` and `ScannerResult`
- [x] Map server-side sorting to API params

### WebSocket Integration

- [x] Connect to `wss://api-rs.dexcelerate.com/ws`
- [x] Subscribe to `scanner-filter` with filter params (e.g., rankBy, chain, isNotHP)
- [x] For each token, subscribe to `pair-stats` (audit/migration)
- [x] For each token, subscribe to `pair` (tick/price updates)
- [ ] Handle `scanner-pairs` events
- [x] Handle `tick` events
- [x] Handle `pair-stats` events
- [x] Implement unsubscribe/cleanup on filter changes/unmount

### Real-time Update Logic

- [x] On `tick`: use latest non-outlier swap, update `priceUsd` from `priceToken1Usd`
- [x] Recalculate `mcap` as `totalSupply * newPrice`
- [ ] Update transactions (buys/sells) and volume
- [ ] Preserve existing price/mcap when processing `scanner-pairs`
- [ ] Remove pairs no longer present for the current page

### Market Cap Calculation

- [x] Initial load priority: `currentMcap` > `initialMcap` > `pairMcapUsd` > `pairMcapUsdInitial` > 0 else 0
- [x] Alternative (once ticks flow): `parseFloat(token1TotalSupplyFormatted) * parseFloat(price)`

### Price Change Percentages

- [x] Use API fields `diff5M`, `diff1H`, `diff6H`, `diff24H` (do not compute from ticks)

### Pair-Stats Handling

- [x] Update audit fields from pair-stats:
  - [x] `mintable` = `mintAuthorityRenounced`
  - [x] `freezable` = `freezeAuthorityRenounced`
  - [x] `honeypot` = `!token1IsHoneypot`
  - [x] `contractVerified` = `isVerified`
- [ ] Update migration progress and liquidity lock if present
- [x] Capture social links and `dexPaid` if provided

### Filtering & Sorting

- [x] Chain filter: ETH, SOL, BASE, BSC
- [x] Minimum volume filter
- [x] Maximum age filter
- [x] Minimum market cap filter
- [x] Exclude honeypots checkbox
- [x] Maintain correct sorting as data updates

### UI/UX & States

- [x] Loading states
- [ ] Error states and recovery
- [x] Empty states
- [ ] Green/red color coding for price changes

### Performance & Stability

- [ ] Virtualize rows; minimize re-renders on frequent WS updates
- [ ] Efficient state management for large datasets and real-time updates

### Deliverables

- [ ] Runnable single-page app (Vite/React) with tables and filters
- [x] Working REST API integration
- [x] Working WebSocket integration
- [ ] Decent styling
- [ ] Brief README explaining approach
- [ ] Error handling and recovery

### Bonus

- [ ] Unit tests
- [ ] Mini price charts
- [ ] Export functionality
- [ ] Advanced filtering options

### Dev Notes

- [x] Use API base `https://api-rs.dexcelerate.com`
- [x] Use CORS browser extension during local development







# Notes
- The following params are removed from API Request
  if (["sortBy", "sortOrder", "a", "isPumpFun"].includes(key)) return;