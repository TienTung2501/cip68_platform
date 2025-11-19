"""
Pydantic models for request/response schemas
Defines the data structures for API endpoints
"""

from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


# ============= Request Models =============

class MintNFTRequest(BaseModel):
    """Request model for minting a new CIP-68 NFT"""
    name: str = Field(..., description="NFT name (max 32 chars)")
    image: str = Field(..., description="Image URL or IPFS hash")
    description: Optional[str] = Field(None, description="NFT description")
    attributes: Optional[List[Dict[str, Any]]] = Field(default_factory=list, description="List of attribute objects with trait_type and value")
    user_address: str = Field(..., description="Address that will receive the user token (222)")


class QueryNFTRequest(BaseModel):
    """Request model for querying NFT metadata"""
    policy_id: str = Field(..., description="Policy ID of the NFT")
    token_name: str = Field(..., description="Base token name (without label)")


class UpdateNFTRequest(BaseModel):
    """Request model for updating NFT metadata"""
    policy_id: str = Field(..., description="Policy ID of the NFT")
    token_name: str = Field(..., description="Base token name")
    new_metadata: Dict[str, Any] = Field(..., description="New metadata to update")
    user_address: str = Field(..., description="Address of the user token owner")
    tx_cbor: Optional[str] = Field(None, description="Unsigned transaction CBOR (if frontend builds tx)")


class BurnNFTRequest(BaseModel):
    """Request model for burning CIP-68 NFT"""
    policy_id: str = Field(..., description="Policy ID of the NFT")
    token_name: str = Field(..., description="Base token name")
    user_address: str = Field(..., description="Address of the user token owner")
    tx_cbor: Optional[str] = Field(None, description="Unsigned transaction CBOR")


class SubmitSignedTxRequest(BaseModel):
    """Request model for submitting a signed transaction"""
    signed_tx_cbor: str = Field(..., description="Signed transaction CBOR hex or witness set from wallet")
    original_tx_cbor: Optional[str] = Field(None, description="Original partially-signed tx (for witness merging)")


class BuildMintTxRequest(BaseModel):
    """Request model for building unsigned mint transaction"""
    name: str = Field(..., description="NFT name")
    image: str = Field(..., description="Image URL or IPFS hash")
    description: Optional[str] = Field(None, description="NFT description")
    attributes: Optional[List[Dict[str, Any]]] = Field(default_factory=list, description="List of attribute objects with trait_type and value")
    user_address: str = Field(..., description="Address to receive user token")


class BuildUpdateTxRequest(BaseModel):
    """Request model for building unsigned update transaction"""
    policy_id: str = Field(..., description="Policy ID")
    token_name: str = Field(..., description="Base token name")
    new_metadata: Dict[str, Any] = Field(..., description="New metadata")
    user_address: str = Field(..., description="User address")


class BuildBurnTxRequest(BaseModel):
    """Request model for building unsigned burn transaction"""
    policy_id: str = Field(..., description="Policy ID")
    token_name: str = Field(..., description="Base token name")
    user_address: str = Field(..., description="User address")


# ============= Response Models =============

class TransactionResponse(BaseModel):
    """Response model for transaction submission"""
    success: bool
    tx_hash: Optional[str] = None
    message: str
    policy_id: Optional[str] = None


class UnsignedTxResponse(BaseModel):
    """Response model containing unsigned transaction for wallet signing"""
    success: bool
    unsigned_tx_cbor: str = Field(..., description="Unsigned transaction CBOR hex")
    tx_hash: str = Field(..., description="Transaction hash for tracking")
    message: str
    policy_id: Optional[str] = Field(None, description="Policy ID (for mint operations)")


class NFTMetadata(BaseModel):
    """NFT metadata structure"""
    name: str
    image: str
    description: Optional[str] = None
    attributes: Optional[Dict[str, Any]] = None
    extra: Optional[Dict[str, Any]] = None


class QueryNFTResponse(BaseModel):
    """Response model for NFT query"""
    success: bool
    policy_id: str
    token_name: str
    reference_token: str
    user_token: str
    metadata: Optional[NFTMetadata] = None
    message: Optional[str] = None


class WalletNFT(BaseModel):
    """Individual NFT in wallet"""
    policy_id: str
    token_name: str
    display_name: str
    reference_token: str
    user_token: str
    amount: str
    metadata: Optional[NFTMetadata] = None


class WalletNFTsResponse(BaseModel):
    """Response model for listing wallet NFTs"""
    success: bool
    address: str
    nfts: List[WalletNFT]
    count: int
    message: Optional[str] = None


class ErrorResponse(BaseModel):
    """Standard error response"""
    success: bool = False
    error: str
    details: Optional[str] = None
