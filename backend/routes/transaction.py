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
            
            try:
                original_tx = Transaction.from_cbor(original_tx_bytes)
            except Exception as parse_error:
                print(f"❌ Failed to parse original transaction: {parse_error}")
                print(f"🔍 Original TX CBOR length: {len(original_tx_bytes)} bytes")
                
                # Try manual reconstruction from CBOR
                import cbor2
                try:
                    cbor_data = cbor2.loads(original_tx_bytes)
                    print(f"🔍 CBOR data structure: {type(cbor_data)}")
                    
                    if isinstance(cbor_data, (list, tuple)) and len(cbor_data) >= 2:
                        from pycardano import TransactionBody
                        
                        # Manually reconstruct transaction
                        tx_body_cbor = cbor_data[0]
                        tx_witnesses_cbor = cbor_data[1]
                        
                        print(f"🔧 Attempting manual reconstruction...")
                        
                        # Parse transaction body
                        tx_body = TransactionBody.from_primitive(tx_body_cbor)
                        
                        # Parse witness set carefully
                        witness_set = TransactionWitnessSet()
                        
                        if isinstance(tx_witnesses_cbor, dict):
                            # VKey witnesses (index 0)
                            if 0 in tx_witnesses_cbor:
                                from pycardano import VerificationKey, VerifyKeyWitness
                                vkey_witnesses = []
                                for witness_pair in tx_witnesses_cbor[0]:
                                    if isinstance(witness_pair, list) and len(witness_pair) == 2:
                                        vkey = VerificationKey.from_primitive(witness_pair[0])
                                        sig = witness_pair[1]
                                        vkey_witnesses.append(VerifyKeyWitness(vkey, sig))
                                witness_set.vkey_witnesses = vkey_witnesses
                            
                            # Native scripts (index 1)
                            if 1 in tx_witnesses_cbor:
                                from pycardano import NativeScript
                                native_scripts = []
                                for script_cbor in tx_witnesses_cbor[1]:
                                    native_scripts.append(NativeScript.from_primitive(script_cbor))
                                witness_set.native_scripts = native_scripts
                            
                            # PlutusV3 scripts (index 6) - Skip parsing, just keep raw
                            if 6 in tx_witnesses_cbor:
                                print(f"⚠️  Skipping PlutusV3 script parsing to avoid deserialization error")
                                # Will be added from backend's original builder
                        
                        original_tx = Transaction(tx_body, witness_set)
                        print(f"✅ Manual reconstruction successful")
                        
                except Exception as manual_error:
                    print(f"❌ Manual reconstruction failed: {manual_error}")
                    raise ValueError(f"Cannot parse original transaction: {parse_error}. Manual attempt: {manual_error}")
            
            # Try multiple ways to parse wallet witness set (CIP-30 wallets vary)
            wallet_witness_set = None
            
            try:
                # Method 1: Direct CBOR deserialization
                wallet_witness_set = TransactionWitnessSet.from_cbor(signed_data_bytes)
                print(f"✓ Parsed witness set using direct CBOR")
            except Exception as e2:
                print(f"⚠️  Direct CBOR parse failed: {e2}")
                
                # Method 2: Try parsing as CBOR primitive first
                try:
                    import cbor2
                    cbor_data = cbor2.loads(signed_data_bytes)
                    print(f"🔍 CBOR data type: {type(cbor_data)}")
                    print(f"🔍 CBOR data: {cbor_data}")
                    
                    # If it's a dict/map, convert to TransactionWitnessSet
                    if isinstance(cbor_data, dict):
                        from pycardano import VerificationKey, TransactionWitnessSet, VerifyKeyWitness
                        
                        vkey_witnesses = []
                        if 0 in cbor_data:  # vkey_witnesses are at index 0
                            for witness_pair in cbor_data[0]:
                                if isinstance(witness_pair, list) and len(witness_pair) == 2:
                                    vkey = VerificationKey.from_primitive(witness_pair[0])
                                    signature = witness_pair[1]
                                    vkey_witnesses.append(VerifyKeyWitness(vkey, signature))
                        
                        wallet_witness_set = TransactionWitnessSet(vkey_witnesses=vkey_witnesses)
                        print(f"✓ Parsed {len(vkey_witnesses)} witnesses from CBOR map")
                    else:
                        raise ValueError(f"Unexpected CBOR type: {type(cbor_data)}")
                        
                except Exception as e3:
                    raise ValueError(f"Failed to parse wallet witness set: {e2}. CBOR parse: {e3}")
            
            if not wallet_witness_set:
                raise ValueError("Could not parse wallet witness set")
            
            print(f"📋 Original tx has {len(original_tx.transaction_witness_set.vkey_witnesses) if original_tx.transaction_witness_set and original_tx.transaction_witness_set.vkey_witnesses else 0} witnesses")
            print(f"📋 Wallet added {len(wallet_witness_set.vkey_witnesses) if wallet_witness_set.vkey_witnesses else 0} witnesses")
            
            # Merge witnesses: combine backend + wallet signatures
            if original_tx.transaction_witness_set:
                # Keep existing backend witnesses (policy key, native scripts, plutus scripts)
                # Add wallet's vkey witnesses
                if wallet_witness_set.vkey_witnesses:
                    if not original_tx.transaction_witness_set.vkey_witnesses:
                        original_tx.transaction_witness_set.vkey_witnesses = []
                    original_tx.transaction_witness_set.vkey_witnesses.extend(
                        wallet_witness_set.vkey_witnesses
                    )
                
                # Wallet usually doesn't return native_scripts or plutus_scripts
                # but merge them if present
                if wallet_witness_set.native_scripts:
                    if not original_tx.transaction_witness_set.native_scripts:
                        original_tx.transaction_witness_set.native_scripts = []
                    original_tx.transaction_witness_set.native_scripts.extend(
                        wallet_witness_set.native_scripts
                    )
                if wallet_witness_set.plutus_v3_script:
                    if not original_tx.transaction_witness_set.plutus_v3_script:
                        original_tx.transaction_witness_set.plutus_v3_script = []
                    original_tx.transaction_witness_set.plutus_v3_script.extend(
                        wallet_witness_set.plutus_v3_script
                    )
                
                # Debug: Show what we have
                print(f"🔍 Final witness set:")
                print(f"   - VKey witnesses: {len(original_tx.transaction_witness_set.vkey_witnesses) if original_tx.transaction_witness_set.vkey_witnesses else 0}")
                print(f"   - Native scripts: {len(original_tx.transaction_witness_set.native_scripts) if original_tx.transaction_witness_set.native_scripts else 0}")
                print(f"   - PlutusV3 scripts: {len(original_tx.transaction_witness_set.plutus_v3_script) if original_tx.transaction_witness_set.plutus_v3_script else 0}")
            else:
                # No existing witnesses, use wallet's (shouldn't happen with partial signing)
                original_tx.transaction_witness_set = wallet_witness_set
            
            total_witnesses = len(original_tx.transaction_witness_set.vkey_witnesses) if original_tx.transaction_witness_set.vkey_witnesses else 0
            print(f"✅ Merged {total_witnesses} total witnesses")
            
            # Check if we need to re-attach PlutusV3 script (for burn operations)
            if hasattr(nft_service, '_temp_burn_validator') and nft_service._temp_burn_validator:
                print(f"🔧 Re-attaching PlutusV3 script for burn operation...")
                if not original_tx.transaction_witness_set.plutus_v3_script:
                    original_tx.transaction_witness_set.plutus_v3_script = []
                original_tx.transaction_witness_set.plutus_v3_script.append(nft_service._temp_burn_validator)
                print(f"✅ PlutusV3 script attached")
                # Clean up
                nft_service._temp_burn_validator = None
            
            print(f"📤 Submitting final transaction...")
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
