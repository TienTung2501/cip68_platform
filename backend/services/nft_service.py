"""
NFT Service Layer - Core business logic for CIP-68 NFT operations
Carefully migrated from tested off_chain scripts
"""

import os
import json
import time
from typing import Dict, Any, List, Optional, Tuple
from pathlib import Path

from pycardano import (
    BlockFrostChainContext,
    TransactionBuilder,
    TransactionOutput,
    Address,
    Value,
    AssetName,
    Asset,
    MultiAsset,
    ScriptHash,
    ScriptPubkey,
    ScriptAll,
    PaymentSigningKey,
    PaymentVerificationKey,
    ExtendedSigningKey,
    ExtendedVerificationKey,
    Transaction,
    TransactionWitnessSet,
    Redeemer,
    plutus_script_hash,
    UTxO,
    Network,
)
from blockfrost import ApiError

from config import settings
from utils.helpers import (
    load_wallet_from_mnemonic,
    load_policy_keys,
    build_token_name,
    create_cip68_datum,
    load_plutus_script,
    apply_params_to_script,
    sync_protocol_parameters,
    get_network_from_string,
)


def parse_address(address_str: str) -> Address:
    """
    Parse address from either bech32 or hex format
    
    Args:
        address_str: Address in bech32 (addr_...) or hex format
    
    Returns:
        Address object
    """
    if address_str.startswith('addr_') or address_str.startswith('stake_'):
        # Bech32 format
        return Address.from_primitive(address_str)
    else:
        # Hex format - convert to bytes first
        try:
            return Address.from_primitive(bytes.fromhex(address_str))
        except Exception as e:
            raise ValueError(f"Invalid address format: {address_str}. Error: {e}")


class NFTService:
    """Service class handling all CIP-68 NFT operations using PyCardano"""
    
    def __init__(self):
        self.network = get_network_from_string(settings.cardano_network)
        self._context = None  # Lazy initialization
        
        # Load policy keys
        self.policy_skey, self.policy_vkey = load_policy_keys(
            settings.policy_skey_path,
            settings.policy_vkey_path
        )
        
        # Build native script: ScriptPubkey → ScriptAll (as in off_chain)
        policy_key_hash = self.policy_vkey.hash()
        pub_key_policy = ScriptPubkey(policy_key_hash)
        self.native_script = ScriptAll([pub_key_policy])
        self.policy_id = self.native_script.hash()
        
        # Load issuer wallet
        self.issuer_skey, self.issuer_vkey, self.issuer_address = load_wallet_from_mnemonic(
            settings.issuer_mnemonic_path,
            self.network
        )
    
    @property
    def context(self) -> BlockFrostChainContext:
        """
        Lazy initialization of BlockFrost context with retry logic
        Only connects when first needed
        """
        if self._context is None:
            max_retries = 3
            retry_delay = 1  # seconds
            
            for attempt in range(max_retries):
                try:
                    self._context = BlockFrostChainContext(
                        project_id=settings.blockfrost_project_id,
                        base_url=self._get_blockfrost_url(),
                    )
                    # CRITICAL: Sync protocol parameters to fix Blockfrost precision issues
                    sync_protocol_parameters(self._context)
                    break  # Success, exit retry loop
                    
                except ApiError as e:
                    if attempt < max_retries - 1:
                        # Retry with exponential backoff
                        wait_time = retry_delay * (2 ** attempt)
                        print(f"⚠️  BlockFrost connection failed (attempt {attempt + 1}/{max_retries}). Retrying in {wait_time}s...")
                        time.sleep(wait_time)
                    else:
                        # Final attempt failed
                        raise RuntimeError(
                            f"Failed to connect to BlockFrost API after {max_retries} attempts: {e}\n"
                            f"Please check:\n"
                            f"1. Your BLOCKFROST_PROJECT_ID is valid\n"
                            f"2. Your network setting is correct: {settings.cardano_network}\n"
                            f"3. BlockFrost service is available\n"
                            f"4. Your internet connection is working"
                        )
                except Exception as e:
                    raise RuntimeError(f"Unexpected error initializing BlockFrost context: {e}")
        return self._context
    
    def _get_blockfrost_url(self) -> str:
        """Get Blockfrost URL based on network"""
        network_name = settings.cardano_network.lower()
        if network_name == "mainnet":
            return "https://cardano-mainnet.blockfrost.io/api"
        elif network_name == "preprod":
            return "https://cardano-preprod.blockfrost.io/api"
        else:  # preview
            return "https://cardano-preview.blockfrost.io/api"
    
    def _retry_api_call(self, func, *args, max_retries=3, **kwargs):
        """
        Retry an API call with exponential backoff
        Handles intermittent BlockFrost API errors
        """
        retry_delay = 0.5  # seconds
        
        for attempt in range(max_retries):
            try:
                return func(*args, **kwargs)
            except ApiError as e:
                # Check if it's a server error (5xx) that we should retry
                error_str = str(e)
                if '500' in error_str or '502' in error_str or '503' in error_str or '504' in error_str:
                    if attempt < max_retries - 1:
                        wait_time = retry_delay * (2 ** attempt)
                        print(f"⚠️  API call failed (attempt {attempt + 1}/{max_retries}). Retrying in {wait_time}s...")
                        time.sleep(wait_time)
                    else:
                        raise  # Final attempt failed, re-raise
                else:
                    # Client error (4xx) or other error - don't retry
                    raise
            except Exception:
                # Non-API errors - don't retry
                raise
        
        # Should not reach here, but just in case
        return func(*args, **kwargs)
    
    def _get_utxos_with_retry(self, address: Address):
        """Get UTxOs with automatic retry on failure"""
        return self._retry_api_call(self.context.utxos, address)
    
    def mint_nft(
        self,
        name: str,
        image: str,
        description: Optional[str],
        attributes: Dict[str, Any],
        user_address_str: str
    ) -> Tuple[str, str]:
        """
        Mint a new CIP-68 NFT (reference token + user token)
        Uses PPBL approach with Native Script (exactly as in off_chain/mint_nft.py)
        
        Args:
            name: NFT name (base name, e.g., "MyNFT")
            image: Image URL or IPFS hash
            description: NFT description
            attributes: Additional metadata attributes
            user_address_str: Bech32 address to receive user token
        
        Returns:
            Tuple of (transaction_hash, policy_id)
        """
        # Build metadata
        metadata = {
            "name": name,
            "image": image,
        }
        if description:
            metadata["description"] = description
        if attributes:
            metadata["attributes"] = attributes
        
        # Build token names using PPBL approach: "100" + name, "222" + name
        ref_token_name_bytes = build_token_name(settings.reference_token_label, name)
        user_token_name_bytes = build_token_name(settings.user_token_label, name)
        
        ref_token_name = AssetName(ref_token_name_bytes)
        user_token_name = AssetName(user_token_name_bytes)
        
        # Create datum for reference token
        datum = create_cip68_datum(metadata)
        
        # Parse user address
        user_address = parse_address(user_address_str)
        
        # Load and parameterize validator
        validator_title = settings.validator_script_title
        policy_id_hex = self.policy_id.to_primitive().hex()
        
        parameterized_validator = apply_params_to_script(
            validator_title,
            policy_id_hex,
            settings.validator_script_path,
            str(Path(settings.validator_script_path).parent)
        )
        
        script_hash = plutus_script_hash(parameterized_validator)
        script_addr = Address(script_hash, network=self.network)
        
        # Build transaction with explicit UTxO selection
        builder = TransactionBuilder(self.context)
        
        # Get fresh UTxOs from blockchain
        utxos = self._get_utxos_with_retry(self.issuer_address)
        if not utxos:
            raise ValueError("No UTxOs available at issuer address")
        
        # Add UTxOs as inputs (PyCardano will auto-select sufficient ones)
        for utxo in utxos:
            builder.add_input(utxo)
        
        # Mint both tokens using MultiAsset
        mint_assets = MultiAsset({
            self.policy_id: Asset({
                ref_token_name: 1,
                user_token_name: 1,
            })
        })
        builder.mint = mint_assets
        
        # Add native script for minting
        builder.native_scripts = [self.native_script]
        
        # Output 1: Reference token (100) → script address with datum
        builder.add_output(
            TransactionOutput(
                address=script_addr,
                amount=Value(
                    coin=2_000_000,  # 2 ADA minimum
                    multi_asset={self.policy_id: Asset({ref_token_name: 1})}
                ),
                datum=datum,
            )
        )
        
        # Output 2: User token (222) → user wallet
        builder.add_output(
            TransactionOutput(
                address=user_address,
                amount=Value(
                    coin=2_000_000,  # 2 ADA
                    multi_asset={self.policy_id: Asset({user_token_name: 1})}
                ),
            )
        )
        
        # Set TTL
        builder.ttl = self.context.last_block_slot + 10000
        
        # Sign with issuer and policy key
        signed_tx = builder.build_and_sign(
            signing_keys=[self.issuer_skey, self.policy_skey],
            change_address=self.issuer_address
        )
        
        # Convert TransactionId to string for API response
        tx_hash = signed_tx.id.to_primitive().hex()
        
        # Submit transaction
        self.context.submit_tx(signed_tx.to_cbor())
        
        return tx_hash, policy_id_hex
    
    def build_unsigned_mint_tx(
        self,
        name: str,
        image: str,
        description: Optional[str],
        attributes: Dict[str, Any],
        user_address_str: str
    ) -> str:
        """
        Build unsigned mint transaction for wallet signing
        USER pays fees and signs, backend only signs with policy key for minting
        
        Returns:
            Partially-signed transaction CBOR hex (policy signature only)
        """
        # Build metadata
        metadata = {
            "name": name,
            "image": image,
        }
        if description:
            metadata["description"] = description
        if attributes:
            metadata["attributes"] = attributes
        
        # Build token names
        ref_token_name_bytes = build_token_name(settings.reference_token_label, name)
        user_token_name_bytes = build_token_name(settings.user_token_label, name)
        
        ref_token_name = AssetName(ref_token_name_bytes)
        user_token_name = AssetName(user_token_name_bytes)
        
        # Create datum
        datum = create_cip68_datum(metadata)
        
        # Parse user address
        user_address = parse_address(user_address_str)
        
        # Load and parameterize validator
        validator_title = settings.validator_script_title
        policy_id_hex = self.policy_id.to_primitive().hex()
        
        parameterized_validator = apply_params_to_script(
            validator_title,
            policy_id_hex,
            settings.validator_script_path,
            str(Path(settings.validator_script_path).parent)
        )
        
        script_hash = plutus_script_hash(parameterized_validator)
        script_addr = Address(script_hash, network=self.network)
        
        # Build transaction - USER pays fees!
        builder = TransactionBuilder(self.context)
        builder.add_input_address(user_address)  # Use USER's UTxOs for fees
        
        # Mint both tokens
        mint_assets = MultiAsset({
            self.policy_id: Asset({
                ref_token_name: 1,
                user_token_name: 1,
            })
        })
        builder.mint = mint_assets
        builder.native_scripts = [self.native_script]
        
        # Outputs
        builder.add_output(
            TransactionOutput(
                address=script_addr,
                amount=Value(
                    coin=2_000_000,
                    multi_asset={self.policy_id: Asset({ref_token_name: 1})}
                ),
                datum=datum,
            )
        )
        
        builder.add_output(
            TransactionOutput(
                address=user_address,
                amount=Value(
                    coin=2_000_000,
                    multi_asset={self.policy_id: Asset({user_token_name: 1})}
                ),
            )
        )
        
        builder.ttl = self.context.last_block_slot + 10000
        
        # PARTIAL SIGNING: Only policy key signs for minting authorization
        # User will sign with their wallet to spend their UTxOs and pay fees
        tx = builder.build_and_sign(
            signing_keys=[self.policy_skey],  # ONLY policy key
            change_address=user_address  # Change goes back to user
        )
        
        # Return partially-signed transaction CBOR hex
        # Contains policy signature, user will add theirs in frontend
        return tx.to_cbor().hex()
    
    def query_nft(self, policy_id_hex: str, base_name: str) -> Dict[str, Any]:
        """
        Query metadata for a CIP-68 NFT by finding its reference token
        (Exactly as in off_chain/query_nft.py)
        
        Args:
            policy_id_hex: Policy ID as hex string
            base_name: Base NFT name (without label, e.g., "DragonNFT")
        
        Returns:
            Dictionary with NFT metadata and details
        """
        # Build reference token name (100 + name)
        ref_token_name_bytes = build_token_name(settings.reference_token_label, base_name)
        
        # Apply policy ID to validator
        validator_title = settings.validator_script_title
        parameterized_validator = apply_params_to_script(
            validator_title,
            policy_id_hex,
            settings.validator_script_path,
            str(Path(settings.validator_script_path).parent)
        )
        
        script_hash = plutus_script_hash(parameterized_validator)
        script_addr = Address(script_hash, network=self.network)
        
        # Query UTxOs at script address
        utxos = self._get_utxos_with_retry(script_addr)
        
        # Find reference token
        found_ref = None
        for utxo in utxos:
            if not utxo.output.amount.multi_asset:
                continue
            
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() != policy_id_hex:
                    continue
                
                for asset_name, qty in assets.items():
                    if asset_name.payload == ref_token_name_bytes:
                        found_ref = utxo
                        break
        
        if not found_ref:
            raise ValueError(f"Reference token not found for {base_name}")
        
        # Decode datum
        datum = found_ref.output.datum
        if not datum:
            raise ValueError("No datum found on reference token")
        
        metadata = self._decode_cip68_datum(datum)
        
        return {
            "policy_id": policy_id_hex,
            "token_name": base_name,
            "metadata": metadata,
            "utxo": f"{found_ref.input.transaction_id}#{found_ref.input.index}"
        }
    
    def _decode_cip68_datum(self, datum) -> Dict[str, Any]:
        """
        Decode CIP-68 metadata from datum
        Structure: CBORTag(121, [name, image, description, attributes, media_type, files])
        Note: Fields are 64-byte truncated as per create_cip68_datum
        """
        import cbor2
        from pycardano.serialization import RawCBOR
        from cbor2 import CBORTag
        
        if isinstance(datum, RawCBOR):
            cbor_data = datum.cbor
            decoded = cbor2.loads(cbor_data)
            
            # Parse CBORTag(121, [...])
            if isinstance(decoded, CBORTag) and decoded.tag == 121:
                fields = decoded.value
                if isinstance(fields, list) and len(fields) >= 6:
                    name = fields[0]
                    image = fields[1]
                    description = fields[2]
                    attributes = fields[3]
                    media_type = fields[4]
                    files = fields[5]
                    
                    # Decode bytes (64-byte truncated)
                    if isinstance(name, bytes):
                        name = name.decode('utf-8', errors='ignore')
                    if isinstance(image, bytes):
                        image = image.decode('utf-8', errors='ignore')
                    if isinstance(description, bytes):
                        description = description.decode('utf-8', errors='ignore')
                    if isinstance(media_type, bytes):
                        media_type = media_type.decode('utf-8', errors='ignore')
                    
                    result = {
                        "name": name,
                        "image": image,
                        "description": description,
                        "media_type": media_type,
                    }
                    
                    # Parse attributes list
                    if isinstance(attributes, list):
                        parsed_attrs = {}
                        for attr in attributes:
                            if isinstance(attr, list) and len(attr) >= 2:
                                trait = attr[0].decode('utf-8', errors='ignore') if isinstance(attr[0], bytes) else str(attr[0])
                                value = attr[1].decode('utf-8', errors='ignore') if isinstance(attr[1], bytes) else str(attr[1])
                                parsed_attrs[trait] = value
                        result["attributes"] = parsed_attrs
                    
                    # Parse files list
                    if isinstance(files, list):
                        parsed_files = []
                        for file in files:
                            if isinstance(file, list) and len(file) >= 2:
                                file_name = file[0].decode('utf-8', errors='ignore') if isinstance(file[0], bytes) else str(file[0])
                                file_uri = file[1].decode('utf-8', errors='ignore') if isinstance(file[1], bytes) else str(file[1])
                                file_media_type = file[2].decode('utf-8', errors='ignore') if len(file) > 2 and isinstance(file[2], bytes) else ""
                                parsed_files.append({
                                    "name": file_name,
                                    "uri": file_uri,
                                    "media_type": file_media_type
                                })
                        result["files"] = parsed_files
                    
                    return result
        
        return {}
    
    def update_nft(
        self,
        policy_id_hex: str,
        base_name: str,
        new_metadata: Dict[str, Any],
        user_address_str: str
    ) -> str:
        """
        Update NFT metadata by spending reference token from validator
        (Exactly as in off_chain/update_nft.py)
        
        Args:
            policy_id_hex: Policy ID hex string
            base_name: Base token name (without label)
            new_metadata: New metadata dict
            user_address_str: User wallet address (must own user token)
        
        Returns:
            Transaction hash
        """
        # Build token names
        ref_token_name_bytes = build_token_name(settings.reference_token_label, base_name)
        user_token_name_bytes = build_token_name(settings.user_token_label, base_name)
        
        ref_token_name = AssetName(ref_token_name_bytes)
        user_token_name = AssetName(user_token_name_bytes)
        
        from pycardano import ScriptHash
        policy_id = ScriptHash.from_primitive(bytes.fromhex(policy_id_hex))
        
        # Parse user address
        user_address = parse_address(user_address_str)
        
        # Apply params to validator
        validator_title = settings.validator_script_title
        parameterized_validator = apply_params_to_script(
            validator_title,
            policy_id_hex,
            settings.validator_script_path,
            str(Path(settings.validator_script_path).parent)
        )
        
        script_hash = plutus_script_hash(parameterized_validator)
        script_addr = Address(script_hash, network=self.network)
        
        # Find reference token at script
        script_utxos = self._get_utxos_with_retry(script_addr)
        ref_utxo = None
        for utxo in script_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == ref_token_name_bytes:
                            ref_utxo = utxo
                            break
                if ref_utxo:
                    break
            if ref_utxo:
                break
        
        if not ref_utxo:
            raise ValueError("Reference token not found")
        
        # Find user token in user wallet
        user_utxos = self._get_utxos_with_retry(user_address)
        user_utxo = None
        for utxo in user_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == user_token_name_bytes:
                            user_utxo = utxo
                            break
                if user_utxo:
                    break
            if user_utxo:
                break
        
        if not user_utxo:
            raise ValueError("User token not found - cannot prove ownership")
        
        # Create new datum
        new_datum = create_cip68_datum(new_metadata)
        
        # Create redeemer
        from utils.helpers import CIP68MetadataPlutus, CIP68UpdateRedeemerData, CIP68RedeemerUpdate
        metadata_cbor_bytes = new_datum.cbor
        metadata_plutus = CIP68MetadataPlutus.from_cbor(metadata_cbor_bytes)
        redeemer_data = CIP68RedeemerUpdate(
            CIP68UpdateRedeemerData(
                new_metadata=metadata_plutus,
                token_name=base_name.encode('utf-8'),
            )
        )
        redeemer = Redeemer(redeemer_data)
        
        # Build transaction
        builder = TransactionBuilder(self.context)
        
        # Add collateral (pure ADA UTxO)
        ada_only_utxos = sorted(
            (u for u in user_utxos if not u.output.amount.multi_asset),
            key=lambda u: u.output.amount.coin,
            reverse=True,
        )
        if not ada_only_utxos:
            raise ValueError("No pure ADA UTxO for collateral")
        
        collateral_utxo = ada_only_utxos[0]
        builder.collaterals.append(collateral_utxo)
        
        fee_utxo = next((u for u in ada_only_utxos if u.input != collateral_utxo.input), None)
        if fee_utxo:
            builder.add_input(fee_utxo)
        else:
            builder.add_input(collateral_utxo)
        
        # Add user token input (to prove ownership)
        builder.add_input(user_utxo)
        
        # Spend reference token from script
        builder.add_script_input(ref_utxo, parameterized_validator, None, redeemer)
        
        # Output: reference token back to script with new datum
        builder.add_output(
            TransactionOutput(
                address=script_addr,
                amount=Value(
                    coin=2_000_000,
                    multi_asset={policy_id: Asset({ref_token_name: 1})}
                ),
                datum=new_datum,
            )
        )
        
        # Output: user token back to user
        builder.add_output(
            TransactionOutput(
                address=user_address,
                amount=Value(
                    coin=2_000_000,
                    multi_asset={policy_id: Asset({user_token_name: 1})}
                ),
            )
        )
        
        builder.ttl = self.context.last_block_slot + 10000
        
        # Build and sign transaction
        # In production, this should return unsigned tx for frontend wallet signing
        # For backend testing, we sign with issuer key
        signed_tx = builder.build_and_sign(
            signing_keys=[self.issuer_skey],  # Using issuer for backend testing
            change_address=user_address
        )
        
        tx_hash = signed_tx.id
        self.context.submit_tx(signed_tx.to_cbor())
        
        return tx_hash
    
    def build_unsigned_update_tx(
        self,
        policy_id_hex: str,
        base_name: str,
        new_metadata: Dict[str, Any],
        user_address_str: str
    ) -> Dict[str, str]:
        """
        Build unsigned update transaction for frontend wallet signing
        
        Returns:
            Dictionary with unsigned_tx_cbor, witness_set_cbor, and required_signers
        """
        # Build token names
        ref_token_name_bytes = build_token_name(settings.reference_token_label, base_name)
        user_token_name_bytes = build_token_name(settings.user_token_label, base_name)
        
        ref_token_name = AssetName(ref_token_name_bytes)
        user_token_name = AssetName(user_token_name_bytes)
        
        from pycardano import ScriptHash
        policy_id = ScriptHash.from_primitive(bytes.fromhex(policy_id_hex))
        
        user_address = parse_address(user_address_str)
        
        # Apply params to validator
        validator_title = settings.validator_script_title
        parameterized_validator = apply_params_to_script(
            validator_title,
            policy_id_hex,
            settings.validator_script_path,
            str(Path(settings.validator_script_path).parent)
        )
        
        script_hash = plutus_script_hash(parameterized_validator)
        script_addr = Address(script_hash, network=self.network)
        
        # Find reference token
        script_utxos = self._get_utxos_with_retry(script_addr)
        ref_utxo = None
        for utxo in script_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == ref_token_name_bytes:
                            ref_utxo = utxo
                            break
                if ref_utxo:
                    break
            if ref_utxo:
                break
        
        if not ref_utxo:
            raise ValueError("Reference token not found")
        
        # Find user token
        user_utxos = self._get_utxos_with_retry(user_address)
        user_utxo = None
        for utxo in user_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == user_token_name_bytes:
                            user_utxo = utxo
                            break
                if user_utxo:
                    break
            if user_utxo:
                break
        
        if not user_utxo:
            raise ValueError("User token not found")
        
        # Create new datum and redeemer
        new_datum = create_cip68_datum(new_metadata)
        
        from utils.helpers import CIP68MetadataPlutus, CIP68UpdateRedeemerData, CIP68RedeemerUpdate
        metadata_cbor_bytes = new_datum.cbor
        metadata_plutus = CIP68MetadataPlutus.from_cbor(metadata_cbor_bytes)
        redeemer_data = CIP68RedeemerUpdate(
            CIP68UpdateRedeemerData(
                new_metadata=metadata_plutus,
                token_name=base_name.encode('utf-8'),
            )
        )
        redeemer = Redeemer(redeemer_data)
        
        # Build transaction
        builder = TransactionBuilder(self.context)
        
        # Add collateral
        ada_only_utxos = sorted(
            (u for u in user_utxos if not u.output.amount.multi_asset),
            key=lambda u: u.output.amount.coin,
            reverse=True,
        )
        if not ada_only_utxos:
            raise ValueError("No pure ADA UTxO for collateral")
        
        collateral_utxo = ada_only_utxos[0]
        builder.collaterals.append(collateral_utxo)
        
        fee_utxo = next((u for u in ada_only_utxos if u.input != collateral_utxo.input), None)
        if fee_utxo:
            builder.add_input(fee_utxo)
        else:
            builder.add_input(collateral_utxo)
        
        builder.add_input(user_utxo)
        builder.add_script_input(ref_utxo, parameterized_validator, None, redeemer)
        
        # Outputs
        builder.add_output(
            TransactionOutput(
                address=script_addr,
                amount=Value(
                    coin=2_000_000,
                    multi_asset={policy_id: Asset({ref_token_name: 1})}
                ),
                datum=new_datum,
            )
        )
        
        builder.add_output(
            TransactionOutput(
                address=user_address,
                amount=Value(
                    coin=2_000_000,
                    multi_asset={policy_id: Asset({user_token_name: 1})}
                ),
            )
        )
        
        builder.ttl = self.context.last_block_slot + 10000
        
        # Build unsigned transaction - NO BACKEND SIGNING
        # User will sign everything with their wallet
        tx_body = builder.build(change_address=user_address)
        
        # Return unsigned tx for frontend wallet to sign
        return {
            "unsigned_tx_cbor": tx_body.to_cbor().hex(),
            "tx_hash": str(tx_body.id),
        }
    
    def burn_nft(
        self,
        policy_id_hex: str,
        base_name: str,
        user_address_str: str
    ) -> str:
        """
        Burn both reference and user tokens
        (Exactly as in off_chain/burn_nft.py)
        
        Args:
            policy_id_hex: Policy ID hex string
            base_name: Base token name (without label)
            user_address_str: User wallet address (must own user token)
        
        Returns:
            Transaction hash
        """
        # Build token names
        ref_token_name_bytes = build_token_name(settings.reference_token_label, base_name)
        user_token_name_bytes = build_token_name(settings.user_token_label, base_name)
        
        ref_token_name = AssetName(ref_token_name_bytes)
        user_token_name = AssetName(user_token_name_bytes)
        
        from pycardano import ScriptHash
        policy_id = ScriptHash.from_primitive(bytes.fromhex(policy_id_hex))
        
        # Parse user address
        user_address = parse_address(user_address_str)
        
        # Apply params to validator
        validator_title = settings.validator_script_title
        parameterized_validator = apply_params_to_script(
            validator_title,
            policy_id_hex,
            settings.validator_script_path,
            str(Path(settings.validator_script_path).parent)
        )
        
        script_hash = plutus_script_hash(parameterized_validator)
        script_addr = Address(script_hash, network=self.network)
        
        # Find reference token at script
        script_utxos = self._get_utxos_with_retry(script_addr)
        ref_utxo = None
        
        for utxo in script_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == ref_token_name_bytes:
                            ref_utxo = utxo
                            break
                if ref_utxo:
                    break
            if ref_utxo:
                break
        
        if not ref_utxo:
            raise ValueError("Reference token not found")
        
        # Find user token in wallet
        user_utxos = self._get_utxos_with_retry(user_address)
        user_utxo = None
        
        for utxo in user_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == user_token_name_bytes:
                            user_utxo = utxo
                            break
                if user_utxo:
                    break
            if user_utxo:
                break
        
        if not user_utxo:
            raise ValueError("User token not found")
        
        # Build burn transaction
        builder = TransactionBuilder(self.context)
        
        # Add collateral
        ada_only_utxos = sorted(
            (u for u in user_utxos if not u.output.amount.multi_asset),
            key=lambda u: u.output.amount.coin,
            reverse=True,
        )
        if not ada_only_utxos:
            raise ValueError("No pure ADA UTxO for collateral")
        
        collateral_utxo = ada_only_utxos[0]
        builder.collaterals.append(collateral_utxo)
        
        fee_utxo = next((u for u in ada_only_utxos if u.input != collateral_utxo.input), None)
        if fee_utxo:
            builder.add_input(fee_utxo)
        else:
            builder.add_input(collateral_utxo)
        
        # Add user token input
        builder.add_input(user_utxo)
        
        # Spend reference token from script with burn redeemer
        from utils.helpers import CIP68RedeemerBurn
        redeemer = Redeemer(CIP68RedeemerBurn(base_name.encode('utf-8')))
        builder.add_script_input(ref_utxo, parameterized_validator, None, redeemer)
        
        # Burn both tokens (negative mint)
        burn_assets = MultiAsset({
            policy_id: Asset({
                ref_token_name: -1,
                user_token_name: -1,
            })
        })
        builder.mint = burn_assets
        builder.native_scripts = [self.native_script]
        
        # Return locked ADA to user
        builder.add_output(
            TransactionOutput(
                address=user_address,
                amount=Value(coin=ref_utxo.output.amount.coin),
            )
        )
        
        builder.ttl = self.context.last_block_slot + 10000
        
        # Build and sign transaction
        # Backend signs with policy key + issuer key for testing
        # In production, use build_unsigned_burn_tx() for frontend wallet signing
        signed_tx = builder.build_and_sign(
            signing_keys=[self.policy_skey, self.issuer_skey],
            change_address=user_address
        )
        
        tx_hash = signed_tx.id
        self.context.submit_tx(signed_tx.to_cbor())
        
        return tx_hash
    
    def build_unsigned_burn_tx(
        self,
        policy_id_hex: str,
        base_name: str,
        user_address_str: str
    ) -> Dict[str, str]:
        """
        Build unsigned burn transaction for frontend wallet signing
        
        Returns:
            Dictionary with unsigned_tx_cbor and tx_hash
        """
        # Build token names
        ref_token_name_bytes = build_token_name(settings.reference_token_label, base_name)
        user_token_name_bytes = build_token_name(settings.user_token_label, base_name)
        
        ref_token_name = AssetName(ref_token_name_bytes)
        user_token_name = AssetName(user_token_name_bytes)
        
        from pycardano import ScriptHash
        policy_id = ScriptHash.from_primitive(bytes.fromhex(policy_id_hex))
        
        user_address = parse_address(user_address_str)
        
        # Apply params to validator
        validator_title = settings.validator_script_title
        parameterized_validator = apply_params_to_script(
            validator_title,
            policy_id_hex,
            settings.validator_script_path,
            str(Path(settings.validator_script_path).parent)
        )
        
        script_hash = plutus_script_hash(parameterized_validator)
        script_addr = Address(script_hash, network=self.network)
        
        # Find tokens
        script_utxos = self._get_utxos_with_retry(script_addr)
        ref_utxo = None
        
        for utxo in script_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == ref_token_name_bytes:
                            ref_utxo = utxo
                            break
                if ref_utxo:
                    break
            if ref_utxo:
                break
        
        if not ref_utxo:
            raise ValueError("Reference token not found")
        
        user_utxos = self._get_utxos_with_retry(user_address)
        user_utxo = None
        
        for utxo in user_utxos:
            if not utxo.output.amount.multi_asset:
                continue
            for pid, assets in utxo.output.amount.multi_asset.items():
                if pid.payload.hex() == policy_id_hex:
                    for asset_name, qty in assets.items():
                        if asset_name.payload == user_token_name_bytes:
                            user_utxo = utxo
                            break
                if user_utxo:
                    break
            if user_utxo:
                break
        
        if not user_utxo:
            raise ValueError("User token not found")
        
        # Build transaction
        builder = TransactionBuilder(self.context)
        
        # Add collateral
        ada_only_utxos = sorted(
            (u for u in user_utxos if not u.output.amount.multi_asset),
            key=lambda u: u.output.amount.coin,
            reverse=True,
        )
        if not ada_only_utxos:
            raise ValueError("No pure ADA UTxO for collateral")
        
        collateral_utxo = ada_only_utxos[0]
        builder.collaterals.append(collateral_utxo)
        
        fee_utxo = next((u for u in ada_only_utxos if u.input != collateral_utxo.input), None)
        if fee_utxo:
            builder.add_input(fee_utxo)
        else:
            builder.add_input(collateral_utxo)
        
        builder.add_input(user_utxo)
        
        # Spend reference token with burn redeemer
        from utils.helpers import CIP68RedeemerBurn
        redeemer = Redeemer(CIP68RedeemerBurn(base_name.encode('utf-8')))
        builder.add_script_input(ref_utxo, parameterized_validator, None, redeemer)
        
        # Burn both tokens
        burn_assets = MultiAsset({
            policy_id: Asset({
                ref_token_name: -1,
                user_token_name: -1,
            })
        })
        builder.mint = burn_assets
        builder.native_scripts = [self.native_script]
        
        # Return locked ADA
        builder.add_output(
            TransactionOutput(
                address=user_address,
                amount=Value(coin=ref_utxo.output.amount.coin),
            )
        )
        
        builder.ttl = self.context.last_block_slot + 10000
        
        # PARTIAL SIGNING: Only policy key signs for burn authorization (negative minting)
        # User will sign with their wallet to spend their UTxOs and user token
        tx = builder.build_and_sign(
            signing_keys=[self.policy_skey],  # ONLY policy key
            change_address=user_address  # Change goes back to user
        )
        
        # WORKAROUND: Remove PlutusV3 scripts from witness set before serialization
        # PyCardano has deserialization issues with PlutusV3 scripts
        # We'll store script separately and attach it during final submission
        plutus_scripts_to_restore = []
        if tx.transaction_witness_set and tx.transaction_witness_set.plutus_v3_script:
            plutus_scripts_to_restore = tx.transaction_witness_set.plutus_v3_script.copy()
            tx.transaction_witness_set.plutus_v3_script = None  # Remove temporarily
            print(f"🔧 Removed {len(plutus_scripts_to_restore)} PlutusV3 scripts for serialization")
        
        # Serialize transaction WITHOUT plutus scripts
        try:
            tx_cbor_hex = tx.to_cbor().hex()
            print(f"✅ Transaction serialized ({len(tx_cbor_hex)//2} bytes)")
            
            # Verify deserialization works
            test_tx = Transaction.from_cbor(bytes.fromhex(tx_cbor_hex))
            print(f"✅ Deserialization test passed")
            
        except Exception as serialize_error:
            print(f"❌ Serialization error: {serialize_error}")
            raise ValueError(f"Failed to serialize burn transaction: {serialize_error}")
        
        # Store script separately to be re-attached during submission
        # Save parameterized_validator reference for later use
        self._temp_burn_validator = parameterized_validator
        print(f"💾 Stored validator for burn operation")
        
        return {
            "unsigned_tx_cbor": tx_cbor_hex,
            "tx_hash": str(tx.id),
            "requires_plutus_script": True,  # Flag to indicate script attachment needed
        }
    
    def list_wallet_nfts(self, wallet_address_str: str) -> List[Dict[str, Any]]:
        """
        List all CIP-68 NFTs owned by a wallet
        Filters for user tokens (label 222) using PPBL string concat approach
        
        Args:
            wallet_address_str: Bech32 or hex wallet address
        
        Returns:
            List of NFT information dictionaries
        """
        # Parse wallet address (supports both bech32 and hex)
        wallet_address = parse_address(wallet_address_str)
        
        # Query all UTxOs for the wallet
        utxos = self._get_utxos_with_retry(wallet_address)
        
        # Filter for user tokens (label 222)
        # Token name format: "222" + base_name (string concat, NOT 4-byte prefix!)
        nfts = []
        user_label_prefix = str(settings.user_token_label)  # "222"
        
        for utxo in utxos:
            if not utxo.output.amount.multi_asset:
                continue
            
            for policy_id, assets in utxo.output.amount.multi_asset.items():
                for asset_name, quantity in assets.items():
                    # Decode token name bytes
                    token_name_str = asset_name.payload.decode('utf-8', errors='ignore')
                    
                    # Check if starts with "222"
                    if token_name_str.startswith(user_label_prefix):
                        # Extract base name: remove "222" prefix
                        base_name = token_name_str[len(user_label_prefix):]
                        policy_id_hex = policy_id.payload.hex()
                        
                        # Try to query metadata from reference token
                        try:
                            metadata_info = self.query_nft(policy_id_hex, base_name)
                            metadata = metadata_info.get('metadata', {})
                        except Exception as e:
                            # If query fails, use placeholder
                            metadata = {
                                "name": base_name,
                                "image": "",
                                "description": "Metadata unavailable"
                            }
                        
                        # Build reference token name
                        ref_token_name_bytes = build_token_name(settings.reference_token_label, base_name)
                        
                        nfts.append({
                            "policy_id": policy_id_hex,
                            "token_name": base_name,
                            "display_name": metadata.get('name', base_name),
                            "reference_token": f"{policy_id_hex}.{ref_token_name_bytes.hex()}",
                            "user_token": f"{policy_id_hex}.{asset_name.payload.hex()}",
                            "amount": str(quantity),
                            "metadata": metadata
                        })
        
        return nfts


# Global service instance
nft_service = NFTService()
