export const STELLAR_EXPLORER_TESTNET =
  'https://stellar.expert/explorer/testnet/tx';

export function stellarTxExplorerUrl(txHash: string): string {
  return `${STELLAR_EXPLORER_TESTNET}/${encodeURIComponent(txHash)}`;
}
