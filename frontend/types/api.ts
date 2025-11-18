/**
 * Backend API Types
 * Type definitions for FastAPI backend responses
 */

export interface NFTMetadata {
  name: string;
  image: string;
  description?: string;
  attributes?: Record<string, any>;
  extra?: Record<string, any>;
}

export interface WalletNFT {
  policy_id: string;
  token_name: string;
  display_name: string;
  reference_token: string;
  user_token: string;
  amount: string;
  metadata?: NFTMetadata;
}

export interface TransactionResponse {
  success: boolean;
  tx_hash?: string;
  message: string;
  policy_id?: string;
}

export interface QueryNFTResponse {
  success: boolean;
  policy_id: string;
  token_name: string;
  reference_token: string;
  user_token: string;
  metadata?: NFTMetadata;
  message?: string;
}

export interface WalletNFTsResponse {
  success: boolean;
  address: string;
  nfts: WalletNFT[];
  count: number;
  message?: string;
}

export interface ErrorResponse {
  success: false;
  error: string;
  details?: string;
}

export interface MintNFTRequest {
  name: string;
  image: string;
  description?: string;
  attributes?: Record<string, any>;
  user_address: string;
}

export interface UpdateNFTRequest {
  policy_id: string;
  token_name: string;
  new_metadata: Record<string, any>;
  user_address: string;
  tx_cbor?: string;
}

export interface BurnNFTRequest {
  policy_id: string;
  token_name: string;
  user_address: string;
  tx_cbor?: string;
}
