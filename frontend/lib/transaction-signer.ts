/**
 * Transaction signing utilities for CIP-30 wallet integration
 * Handles partial signing: backend signs with policy key, user signs with wallet
 */

import { CardanoWallet } from "@/types/wallet";

export interface UnsignedTxResponse {
  success: boolean;
  unsigned_tx_cbor: string;
  tx_hash: string;
  message: string;
  policy_id?: string;
}

export interface SignedTxResponse {
  success: boolean;
  tx_hash: string;
  message: string;
}

/**
 * Build and sign a mint transaction
 */
export async function buildAndSignMintTx(
  wallet: CardanoWallet,
  data: {
    name: string;
    image: string;
    description?: string;
    attributes?: Record<string, any>;
    user_address: string;
  }
): Promise<SignedTxResponse> {
  try {
    // Step 1: Request unsigned transaction from backend
    const buildResponse = await fetch('http://localhost:8000/api/tx/build/mint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!buildResponse.ok) {
      const error = await buildResponse.json();
      throw new Error(error.detail || 'Failed to build transaction');
    }

    const unsignedTx: UnsignedTxResponse = await buildResponse.json();

    // Step 2: Sign transaction with wallet
    // partialSign=true allows wallet to add signature to backend's already-signed tx
    // CIP-30 returns witness set CBOR with user's signature
    console.log('🖊️ Signing transaction with wallet...');
    const witnessSetCbor = await wallet.signTx(unsignedTx.unsigned_tx_cbor, true);

    // Step 3: Submit with both witness set and original tx for backend to merge
    const submitResponse = await fetch('http://localhost:8000/api/tx/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        signed_tx_cbor: witnessSetCbor,  // Wallet's witness set
        original_tx_cbor: unsignedTx.unsigned_tx_cbor  // Backend's partially-signed tx
      }),
    });

    if (!submitResponse.ok) {
      const error = await submitResponse.json();
      throw new Error(error.detail || 'Failed to submit transaction');
    }

    const result: SignedTxResponse = await submitResponse.json();
    console.log('✅ Transaction submitted:', result.tx_hash);

    return result;
  } catch (error: any) {
    console.error('❌ Transaction failed:', error);
    throw error;
  }
}

/**
 * Build and sign an update transaction
 */
export async function buildAndSignUpdateTx(
  wallet: CardanoWallet,
  data: {
    policy_id: string;
    token_name: string;
    new_metadata: Record<string, any>;
    user_address: string;
  }
): Promise<SignedTxResponse> {
  try {
    // Step 1: Build unsigned transaction
    const buildResponse = await fetch('http://localhost:8000/api/tx/build/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!buildResponse.ok) {
      const error = await buildResponse.json();
      throw new Error(error.detail || 'Failed to build update transaction');
    }

    const unsignedTx: UnsignedTxResponse = await buildResponse.json();

    // Step 2: Sign with wallet
    console.log('🖊️ Signing update transaction...');
    const witnessSetCbor = await wallet.signTx(unsignedTx.unsigned_tx_cbor, true);

    // Step 3: Submit with witness set and original tx
    const submitResponse = await fetch('http://localhost:8000/api/tx/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        signed_tx_cbor: witnessSetCbor,
        original_tx_cbor: unsignedTx.unsigned_tx_cbor
      }),
    });

    if (!submitResponse.ok) {
      const error = await submitResponse.json();
      throw new Error(error.detail || 'Failed to submit update transaction');
    }

    const result: SignedTxResponse = await submitResponse.json();
    console.log('✅ Update transaction submitted:', result.tx_hash);

    return result;
  } catch (error: any) {
    console.error('❌ Update failed:', error);
    throw error;
  }
}

/**
 * Build and sign a burn transaction
 */
export async function buildAndSignBurnTx(
  wallet: CardanoWallet,
  data: {
    policy_id: string;
    token_name: string;
    user_address: string;
  }
): Promise<SignedTxResponse> {
  try {
    // Step 1: Build unsigned transaction
    const buildResponse = await fetch('http://localhost:8000/api/tx/build/burn', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!buildResponse.ok) {
      const error = await buildResponse.json();
      throw new Error(error.detail || 'Failed to build burn transaction');
    }

    const unsignedTx: UnsignedTxResponse = await buildResponse.json();

    // Step 2: Sign with wallet
    console.log('🖊️ Signing burn transaction...');
    const witnessSetCbor = await wallet.signTx(unsignedTx.unsigned_tx_cbor, true);

    // Step 3: Submit with witness set and original tx
    const submitResponse = await fetch('http://localhost:8000/api/tx/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        signed_tx_cbor: witnessSetCbor,
        original_tx_cbor: unsignedTx.unsigned_tx_cbor
      }),
    });

    if (!submitResponse.ok) {
      const error = await submitResponse.json();
      throw new Error(error.detail || 'Failed to submit burn transaction');
    }

    const result: SignedTxResponse = await submitResponse.json();
    console.log('✅ Burn transaction submitted:', result.tx_hash);

    return result;
  } catch (error: any) {
    console.error('❌ Burn failed:', error);
    throw error;
  }
}

/**
 * Generic transaction signing helper
 * Can be used for any unsigned transaction
 */
export async function signAndSubmitTx(
  wallet: CardanoWallet,
  unsignedTxCbor: string
): Promise<string> {
  try {
    // Sign transaction
    const signedTxCbor = await wallet.signTx(unsignedTxCbor, true);

    // Submit to backend
    const response = await fetch('http://localhost:8000/api/tx/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ signed_tx_cbor: signedTxCbor }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to submit transaction');
    }

    const result = await response.json();
    return result.tx_hash;
  } catch (error: any) {
    console.error('❌ Sign and submit failed:', error);
    throw error;
  }
}
