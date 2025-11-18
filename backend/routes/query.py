"""
API Routes for NFT Querying
Handles retrieving NFT metadata from blockchain
"""

from fastapi import APIRouter, HTTPException
from models.schemas import (
    QueryNFTRequest,
    QueryNFTResponse,
    NFTMetadata,
    ErrorResponse
)
from services.nft_service import nft_service

router = APIRouter(prefix="/api/nft", tags=["NFT Operations"])


@router.post("/query", response_model=QueryNFTResponse)
async def query_nft(request: QueryNFTRequest):
    """
    Query NFT metadata from blockchain
    
    Teaching Points:
    - Queries validator address for reference token
    - Extracts metadata from UTxO datum
    - Uses BlockFrostChainContext for blockchain queries
    - Demonstrates CIP-68 token structure
    """
    try:
        result = nft_service.query_nft(
            policy_id=request.policy_id,
            token_name=request.token_name
        )
        
        metadata = None
        if result.get('metadata'):
            metadata = NFTMetadata(**result['metadata'])
        
        return QueryNFTResponse(
            success=True,
            policy_id=result['policy_id'],
            token_name=result['token_name'],
            reference_token=result['reference_token'],
            user_token=result['user_token'],
            metadata=metadata,
            message="Successfully retrieved NFT metadata"
        )
    
    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Failed to query NFT: {str(e)}"
        )
