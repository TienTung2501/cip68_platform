/**
 * Cardano Wallet Types (CIP-30 Standard)
 * Type definitions for wallet connection
 */

export interface WalletApi {
  getNetworkId(): Promise<number>;
  getUtxos(): Promise<string[] | undefined>;
  getBalance(): Promise<string>;
  getUsedAddresses(): Promise<string[]>;
  getUnusedAddresses(): Promise<string[]>;
  getChangeAddress(): Promise<string>;
  getRewardAddresses(): Promise<string[]>;
  signTx(tx: string, partialSign?: boolean): Promise<string>;
  signData(address: string, payload: string): Promise<{ signature: string; key: string }>;
  submitTx(tx: string): Promise<string>;
}

export interface Wallet {
  name: string;
  icon: string;
  apiVersion: string;
  enable(): Promise<WalletApi>;
  isEnabled(): Promise<boolean>;
}

export interface CardanoWindow extends Window {
  cardano?: {
    nami?: Wallet;
    eternl?: Wallet;
    flint?: Wallet;
    lace?: Wallet;
    [key: string]: Wallet | undefined;
  };
}

export interface ConnectedWallet {
  name: string;
  icon: string;
  api: WalletApi;
  address: string;
  network: number;
}

export interface WalletState {
  connected: boolean;
  wallet: ConnectedWallet | null;
  connecting: boolean;
  error: string | null;
}

// Type alias for transaction signing
export type CardanoWallet = WalletApi;
