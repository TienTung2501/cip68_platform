"""
API Routes for Unsigned Transaction Building
Returns unsigned transactions for frontend wallet signing
"""

from fastapi import APIRouter, HTTPException
from models.schemas import (
    BuildMintTxRequest,
    BuildUpdateTxRequest,
    BuildBurnTxRequest,
    SubmitSignedTxRequest,
    UnsignedTxResponse,
    TransactionResponse,
)
from services.nft_service import nft_service

router = APIRouter(prefix="/api/tx", tags=["Transaction Building"])


@router.post("/build/mint", response_model=UnsignedTxResponse)
async def build_mint_transaction(request: BuildMintTxRequest):
    """
    Build unsigned mint transaction for wallet signing
    
    Flow:
    1. Backend builds transaction with inputs/outputs
    2. Returns unsigned CBOR to frontend
    3. Frontend wallet signs with CIP-30
    4. Frontend submits signed tx
    """
    try:
        unsigned_tx_cbor = nft_service.build_unsigned_mint_tx(
            name=request.name,
            image=request.image,
            description=request.description,
            attributes=request.attributes,
            user_address_str=request.user_address
        )
        
        policy_id = nft_service.policy_id.to_primitive().hex()
        
        return UnsignedTxResponse(
            success=True,
            unsigned_tx_cbor=unsigned_tx_cbor,
            tx_hash="",  # Will be computed after signing
            message="Unsigned mint transaction ready for wallet signing",
            policy_id=policy_id
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to build mint transaction: {str(e)}"
        )


@router.post("/build/update", response_model=UnsignedTxResponse)
async def build_update_transaction(request: BuildUpdateTxRequest):
    """
    Build unsigned update transaction for wallet signing
    
    User must own the user token (222) to update metadata
    """
    try:
        result = nft_service.build_unsigned_update_tx(
            policy_id_hex=request.policy_id,
            base_name=request.token_name,
            new_metadata=request.new_metadata,
            user_address_str=request.user_address
        )
        
        return UnsignedTxResponse(
            success=True,
            unsigned_tx_cbor=result["unsigned_tx_cbor"],
            tx_hash=result["tx_hash"],
            message="Unsigned update transaction ready for wallet signing"
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to build update transaction: {str(e)}"
        )


@router.post("/build/burn", response_model=UnsignedTxResponse)
async def build_burn_transaction(request: BuildBurnTxRequest):
    """
    Build unsigned burn transaction for wallet signing
    
    Burns both reference (100) and user (222) tokens
    """
    try:
        result = nft_service.build_unsigned_burn_tx(
            policy_id_hex=request.policy_id,
            base_name=request.token_name,
            user_address_str=request.user_address
        )
        
        return UnsignedTxResponse(
            success=True,
            unsigned_tx_cbor=result["unsigned_tx_cbor"],
            tx_hash=result["tx_hash"],
            message="Unsigned burn transaction ready for wallet signing"
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to build burn transaction: {str(e)}"
        )


@router.post("/submit", response_model=TransactionResponse)
async def submit_signed_transaction(request: SubmitSignedTxRequest):
    """
    Submit a wallet-signed transaction to the blockchain
    
    Flow:
    1. Frontend receives partially-signed tx from /build/* endpoint (has backend signature)
    2. User signs with wallet - CIP-30 returns witness set with user's signature
    3. Frontend sends both original tx and witness set here
    4. Backend merges witnesses and submits complete transaction
    """
    try:
        from pycardano import Transaction, TransactionWitnessSet
        
        # Convert hex to bytes
        signed_data_bytes = bytes.fromhex(request.signed_tx_cbor)
        
        # Try to parse as complete transaction first
        try:
            tx = Transaction.from_cbor(signed_data_bytes)
            # Already complete transaction, submit directly
            print(f"📤 Submitting complete transaction...")
            tx_hash = nft_service.context.submit_tx(tx.to_cbor())
        except Exception as e1:
            # Not a complete transaction - must be witness set from wallet
            if not request.original_tx_cbor:
                raise ValueError(
                    "Received witness set but no original transaction provided. "
                    "Please provide original_tx_cbor for witness merging."
                )
            
            print(f"🔗 Merging witness set with original transaction...")
            
            # Parse original partially-signed transaction
            original_tx_bytes = bytes.fromhex(request.original_tx_cbor)
            original_tx = Transaction.from_cbor(original_tx_bytes)
            
            # Parse wallet witness set
            wallet_witness_set = TransactionWitnessSet.from_cbor(signed_data_bytes)
            
            print(f"📋 Original tx has {len(original_tx.transaction_witness_set.vkey_witnesses) if original_tx.transaction_witness_set and original_tx.transaction_witness_set.vkey_witnesses else 0} witnesses")
            print(f"📋 Wallet added {len(wallet_witness_set.vkey_witnesses) if wallet_witness_set.vkey_witnesses else 0} witnesses")
            
            # Merge witnesses: combine backend + wallet signatures
            if original_tx.transaction_witness_set:
                # Original has backend's signature, add wallet's
                if wallet_witness_set.vkey_witnesses:
                    if not original_tx.transaction_witness_set.vkey_witnesses:
                        original_tx.transaction_witness_set.vkey_witnesses = []
                    original_tx.transaction_witness_set.vkey_witnesses.extend(
                        wallet_witness_set.vkey_witnesses
                    )
            else:
                # No existing witnesses, use wallet's
                original_tx.transaction_witness_set = wallet_witness_set
            
            total_witnesses = len(original_tx.transaction_witness_set.vkey_witnesses) if original_tx.transaction_witness_set.vkey_witnesses else 0
            print(f"✅ Merged {total_witnesses} total witnesses - submitting...")
            tx_hash = nft_service.context.submit_tx(original_tx.to_cbor())
        
        return TransactionResponse(
            success=True,
            tx_hash=tx_hash,
            message="Transaction submitted successfully"
        )
    
    except Exception as e:
        import traceback
        print(f"❌ Submit error: {e}")
        traceback.print_exc()
        raise HTTPException(
            status_code=400,
            detail=f"Failed to submit transaction: {str(e)}"
        )
