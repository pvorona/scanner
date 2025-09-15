import { API_BASE_URL } from '../constants';
import type { GetScannerResultParams, ScannerApiResponse } from '../types';

export async function getScanner(input: GetScannerResultParams) {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(input)) {
    if (value) {
      searchParams.set(key, value.toString());
    }
  }

  const query = searchParams.size === 0 ? '' : `?${searchParams.toString()}`;

  const response = await fetch(`${API_BASE_URL}/scanner${query}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  return response.json() as Promise<ScannerApiResponse>;
}
