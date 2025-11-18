"""
API Routes for NFT Minting
Handles CIP-68 NFT creation
"""

from fastapi import APIRouter, HTTPException
from models.schemas import (
    MintNFTRequest,
    TransactionResponse,
    ErrorResponse
)
from services.nft_service import nft_service

router = APIRouter(prefix="/api/nft", tags=["NFT Operations"])


@router.post("/mint", response_model=TransactionResponse)
async def mint_nft(request: MintNFTRequest):
    """
    Mint a new CIP-68 NFT (Reference Token + User Token)
    
    Teaching Points:
    - Creates two tokens: (100) reference token and (222) user token
    - Reference token goes to validator with metadata datum
    - User token goes to owner's address
    - Uses PyCardano TransactionBuilder
    - Native script minting with policy keys
    """
    try:
        tx_hash, policy_id = nft_service.mint_nft(
            name=request.name,
            image=request.image,
            description=request.description,
            attributes=request.attributes,
            user_address_str=request.user_address
        )
        
        return TransactionResponse(
            success=True,
            tx_hash=tx_hash,
            policy_id=policy_id,
            message=f"Successfully minted NFT: {request.name}"
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to mint NFT: {str(e)}"
        )
