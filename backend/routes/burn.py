"""
API Routes for NFT Burning
Handles permanent destruction of CIP-68 NFTs
"""

from fastapi import APIRouter, HTTPException
from models.schemas import (
    BurnNFTRequest,
    TransactionResponse,
    ErrorResponse
)
from services.nft_service import nft_service

router = APIRouter(prefix="/api/nft", tags=["NFT Operations"])


@router.post("/burn", response_model=TransactionResponse)
async def burn_nft(request: BurnNFTRequest):
    """
    Burn CIP-68 NFT (both reference and user tokens)
    
    Teaching Points:
    - Burns both tokens: reference (100) and user (222)
    - Spends reference token from validator
    - Spends user token from owner's wallet
    - Uses negative minting (burning)
    - Requires policy key signing
    - Permanent and irreversible operation
    """
    try:
        tx_hash = nft_service.burn_nft(
            policy_id=request.policy_id,
            token_name=request.token_name,
            user_address_str=request.user_address
        )
        
        return TransactionResponse(
            success=True,
            tx_hash=tx_hash,
            message=f"Successfully burned NFT"
        )
    
    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to burn NFT: {str(e)}"
        )
