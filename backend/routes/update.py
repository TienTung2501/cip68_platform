"""
API Routes for NFT Metadata Updates
Handles updating CIP-68 NFT metadata through validator
"""

from fastapi import APIRouter, HTTPException
from models.schemas import (
    UpdateNFTRequest,
    TransactionResponse,
    ErrorResponse
)
from services.nft_service import nft_service

router = APIRouter(prefix="/api/nft", tags=["NFT Operations"])


@router.post("/update", response_model=TransactionResponse)
async def update_nft(request: UpdateNFTRequest):
    """
    Update NFT metadata by spending reference token from validator
    
    Teaching Points:
    - Spends reference token UTxO from validator
    - Requires user token ownership verification
    - Creates new datum with updated metadata
    - Sends reference token back to validator
    - Uses PlutusV3 script execution
    - Demonstrates redeemer usage
    """
    try:
        tx_hash = nft_service.update_nft(
            policy_id=request.policy_id,
            token_name=request.token_name,
            new_metadata=request.new_metadata,
            user_address_str=request.user_address
        )
        
        return TransactionResponse(
            success=True,
            tx_hash=tx_hash,
            message=f"Successfully updated NFT metadata"
        )
    
    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to update NFT: {str(e)}"
        )
