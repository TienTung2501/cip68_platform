# Partial Signing Implementation for CIP-68 NFT Platform

## Overview

Implemented **partial signing** pattern where backend signs transactions with policy key (issuer) and frontend wallet adds user signature. This is required for operations involving native script minting policies.

## Why Partial Signing?

### Operations Requiring Policy Key Signature

1. **Minting**: Requires `policy_skey` to authorize token creation under native script policy
2. **Burning**: Requires `policy_skey` to authorize token destruction (negative minting)
3. **Updating**: Only requires user signature (no policy key needed)

### Security Benefits

- Policy key stays secure on backend server
- User maintains full custody of their wallet keys
- Each party signs only what they control
- CIP-30 `signTx(cbor, partialSign=true)` enables multi-signature transactions

## Implementation Details

### Backend Changes

#### 1. Mint Transaction (`services/nft_service.py`)

**Before:**
```python
# Build unsigned transaction
tx_body = builder.build(change_address=self.issuer_address)
return tx_body.to_cbor().hex()
```

**After:**
```python
# Build and sign with policy key (partial signing)
# Issuer signs with policy_skey for minting authorization
# User will add their signature in frontend
tx = builder.build_and_sign(
    signing_keys=[self.policy_skey],
    change_address=self.issuer_address
)
return tx.to_cbor().hex()
```

**Why:** Minting requires policy key signature to authorize token creation. Backend signs first, frontend adds user signature.

#### 2. Burn Transaction (`services/nft_service.py`)

**Before:**
```python
# Build unsigned transaction
tx_body = builder.build(change_address=user_address)
return {"unsigned_tx_cbor": tx_body.to_cbor().hex(), "tx_hash": tx_body.id}
```

**After:**
```python
# Build and sign with policy key (partial signing)
# Burn needs policy_skey for minting authorization
# User will add their signature in frontend
tx = builder.build_and_sign(
    signing_keys=[self.policy_skey],
    change_address=user_address
)
return {"unsigned_tx_cbor": tx.to_cbor().hex(), "tx_hash": tx.id}
```

**Why:** Burning (negative minting) requires policy key signature. Backend signs with policy key, user adds signature in frontend.

#### 3. Update Transaction (No Changes Needed)

Update transactions only need user signature to prove ownership via user token (222). No policy key signature required.

### Frontend Changes

#### 1. Type System Fixes

**Added CardanoWallet Type Alias (`types/wallet.ts`):**
```typescript
// Type alias for transaction signing
export type CardanoWallet = WalletApi;
```

**Added Address Property to Context (`contexts/wallet-context.tsx`):**
```typescript
interface WalletContextType extends WalletState {
  connect: (walletName: string) => Promise<void>;
  disconnect: () => void;
  getAvailableWallets: () => { name: string; icon: string; installed: boolean }[];
  address: string | null;  // ← Added this
}

// Provider value:
value={{
  ...state,
  connect,
  disconnect,
  getAvailableWallets,
  address: state.wallet?.address || null,  // ← Computed from wallet
}}
```

#### 2. Transaction Signing (`lib/transaction-signer.ts`)

Already correctly implemented with `partialSign=true`:

```typescript
// Step 2: Sign transaction with wallet
console.log('🖊️ Signing transaction with wallet...');
const signedTxCbor = await wallet.signTx(unsignedTx.unsigned_tx_cbor, true);
```

The `true` parameter enables partial signing, allowing user wallet to add signature to backend's already-signed transaction.

#### 3. Mint Page Fix (`app/mint/page.tsx`)

**Before:**
```typescript
const result = await buildAndSignMintTx(wallet, {
```

**After:**
```typescript
// Pass wallet.api (WalletApi interface) not wallet (ConnectedWallet)
const result = await buildAndSignMintTx(wallet.api, {
```

**Why:** Transaction signing functions expect `WalletApi` interface (CIP-30 methods like `signTx`, `submitTx`), not the full `ConnectedWallet` object.

## Transaction Flow

### Mint Transaction Flow

```
1. Frontend: User fills mint form
2. Frontend → Backend: POST /api/tx/build/mint with metadata
3. Backend: 
   - Builds transaction with minting
   - Signs with policy_skey (partial signature)
   - Returns partially-signed CBOR
4. Frontend: 
   - Receives partially-signed tx
   - Calls wallet.signTx(cbor, partialSign=true)
   - User signs in wallet popup
   - Wallet merges both signatures
5. Frontend → Backend: POST /api/tx/submit with fully-signed CBOR
6. Backend: Submits to blockchain
7. Frontend: Shows success with tx hash
```

### Burn Transaction Flow

```
1. Frontend: User clicks burn on NFT
2. Frontend → Backend: POST /api/tx/build/burn
3. Backend:
   - Finds reference token (100) and user token (222)
   - Builds burn transaction (negative minting)
   - Signs with policy_skey (partial signature)
   - Returns partially-signed CBOR
4. Frontend:
   - Receives partially-signed tx
   - Calls wallet.signTx(cbor, partialSign=true)
   - User signs in wallet popup
   - Wallet merges both signatures
5. Frontend → Backend: POST /api/tx/submit
6. Backend: Submits to blockchain
7. Frontend: Shows success
```

### Update Transaction Flow

```
1. Frontend: User edits metadata
2. Frontend → Backend: POST /api/tx/build/update
3. Backend:
   - Builds update transaction
   - Returns UNSIGNED CBOR (no policy key needed!)
4. Frontend:
   - Receives unsigned tx
   - Calls wallet.signTx(cbor, partialSign=false)
   - User signs in wallet popup
5. Frontend → Backend: POST /api/tx/submit
6. Backend: Submits to blockchain
7. Frontend: Shows success
```

## CIP-30 Partial Signing

### API Signature

```typescript
signTx(tx: string, partialSign?: boolean): Promise<string>
```

**Parameters:**
- `tx`: CBOR hex of transaction to sign
- `partialSign`: If `true`, allows signing already-signed transactions

**Returns:** Witness set CBOR hex

### How It Works

1. **Backend signs first**: Creates witness set with policy key signature
2. **Transaction CBOR contains**: Transaction body + backend's witness set
3. **Frontend calls wallet.signTx()**: Wallet adds user's witness to existing set
4. **Wallet returns**: Complete witness set with both signatures
5. **Submit**: Transaction with all required signatures

## Security Considerations

### ✅ Secure Practices

- Policy key never leaves backend server
- User wallet only signs what they see in popup
- CIP-30 standard ensures wallet isolation
- Each party signs independently
- Blockchain validates all signatures

### ⚠️ Important Notes

- Backend MUST validate all transaction parameters before signing
- Frontend should display transaction details to user before signing
- Never trust frontend-provided addresses without validation
- Always verify token ownership before allowing burns/updates

## Testing

### Test Mint with Partial Signing

```bash
# Start backend
cd backend
uvicorn main:app --reload

# Start frontend (new terminal)
cd frontend
npm run dev

# In browser:
1. Connect wallet (Nami/Eternl on Preview testnet)
2. Fill mint form
3. Click "Mint NFT"
4. Backend signs with policy key
5. Wallet popup shows transaction
6. User signs → Both signatures merged
7. Transaction submits successfully
```

### Verify Signatures

Check transaction on explorer:
- Should have 2 witness sets (vkeys)
- One from policy key (backend)
- One from user wallet (frontend)

## References

- **CIP-30**: Cardano dApp-Wallet Web Bridge
- **CIP-68**: Datum Metadata Standard
- **PyCardano**: `build_and_sign()` creates partial signatures
- **Off-chain code**: `mint_nft.py` and `burn_nft.py` use same pattern

## Related Files

### Backend
- `backend/services/nft_service.py` - Partial signing implementation
- `backend/routes/transaction.py` - Unsigned tx endpoints
- `off_chain/mint_nft.py` - Reference implementation

### Frontend
- `frontend/lib/transaction-signer.ts` - CIP-30 signing utilities
- `frontend/app/mint/page.tsx` - Mint page with wallet signing
- `frontend/types/wallet.ts` - Type definitions
- `frontend/contexts/wallet-context.tsx` - Wallet state management

## Next Steps

1. ✅ Fix TypeScript errors (COMPLETED)
2. ✅ Implement partial signing in backend (COMPLETED)
3. ✅ Update frontend to use wallet.api (COMPLETED)
4. ⏳ Update dialog components for update/burn operations
5. ⏳ Test full flow on Preview testnet
6. ⏳ Add transaction preview before signing
7. ⏳ Implement error handling for signature rejection
