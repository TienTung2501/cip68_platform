"""
API Routes for Wallet NFT Listing
Handles querying all CIP-68 NFTs owned by a wallet
"""

from fastapi import APIRouter, HTTPException, Path
from models.schemas import (
    WalletNFTsResponse,
    WalletNFT,
    NFTMetadata,
    ErrorResponse
)
from services.nft_service import nft_service

router = APIRouter(prefix="/api/wallet", tags=["Wallet Operations"])


@router.get("/{address}/nfts", response_model=WalletNFTsResponse)
async def list_wallet_nfts(
    address: str = Path(..., description="Bech32 wallet address")
):
    """
    List all CIP-68 NFTs owned by a wallet address
    
    Teaching Points:
    - Queries all UTxOs for a given address
    - Filters for CIP-68 user tokens (label 222)
    - Extracts token information and metadata
    - Demonstrates batch blockchain queries
    - Shows how to identify CIP-68 tokens by label prefix
    
    This endpoint is crucial for building NFT portfolio pages
    """
    try:
        nfts_data = nft_service.list_wallet_nfts(address)
        
        # Convert to response models
        nfts = []
        for nft_data in nfts_data:
            metadata = None
            if nft_data.get('metadata'):
                metadata = NFTMetadata(**nft_data['metadata'])
            
            nfts.append(WalletNFT(
                policy_id=nft_data['policy_id'],
                token_name=nft_data['token_name'],
                display_name=nft_data['display_name'],
                reference_token=nft_data['reference_token'],
                user_token=nft_data['user_token'],
                amount=nft_data['amount'],
                metadata=metadata
            ))
        
        return WalletNFTsResponse(
            success=True,
            address=address,
            nfts=nfts,
            count=len(nfts),
            message=f"Found {len(nfts)} CIP-68 NFT(s)"
        )
    
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )
    except Exception as e:
        import traceback
        print(f"❌ Error listing wallet NFTs: {e}")
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to list wallet NFTs: {str(e)}"
        )
