"""
Utility helper functions
Reused logic from off_chain/utils/helpers.py
"""

import os
import json
import cbor2
import subprocess
import tempfile
from typing import Dict, Any, Tuple, List
from pathlib import Path
from dataclasses import dataclass, replace
from fractions import Fraction

from pycardano import (
    PaymentSigningKey,
    PaymentVerificationKey,
    ExtendedSigningKey,
    ExtendedVerificationKey,
    PaymentKeyPair,
    Address,
    Network,
    PlutusData,
    PlutusV3Script,
    plutus_script_hash,
    RawCBOR,
    crypto,
)
from cbor2 import CBORTag
from mnemonic import Mnemonic


@dataclass
class CIP68MetadataPlutus(PlutusData):
    """CIP-68 metadata structure as PlutusData."""
    CONSTR_ID = 0
    
    name: bytes
    image: bytes
    description: bytes
    attributes: List[List[bytes]]
    media_type: bytes
    files: List[bytes]


@dataclass
class CIP68UpdateRedeemerData(PlutusData):
    """Redeemer payload for updating metadata."""
    CONSTR_ID = 0
    
    new_metadata: CIP68MetadataPlutus
    token_name: bytes


@dataclass
class CIP68RedeemerUpdate(PlutusData):
    """Action redeemer wrapping update payload."""
    CONSTR_ID = 0
    
    update: CIP68UpdateRedeemerData


@dataclass
class CIP68RedeemerBurn(PlutusData):
    """Action redeemer for burning both CIP-68 tokens."""
    CONSTR_ID = 1
    
    token_name: bytes


def sync_protocol_parameters(chain_context):
    """
    Ensure protocol parameters from Blockfrost use exact rational values.
    Critical for transaction building to avoid precision errors.
    """
    import time
    from blockfrost import ApiError
    
    # Force fetch of latest parameters to avoid Blockfrost cache staleness
    chain_context._protocol_param = None

    # Retry logic for fetching protocol parameters
    max_retries = 3
    retry_delay = 0.5
    
    for attempt in range(max_retries):
        try:
            raw_params = chain_context.api.epoch_latest_parameters()
            break
        except ApiError as e:
            if '500' in str(e) or '502' in str(e) or '503' in str(e) or '504' in str(e):
                if attempt < max_retries - 1:
                    wait_time = retry_delay * (2 ** attempt)
                    print(f"⚠️  Failed to fetch protocol parameters (attempt {attempt + 1}/{max_retries}). Retrying in {wait_time}s...")
                    time.sleep(wait_time)
                else:
                    raise
            else:
                raise
    precise_price_mem = Fraction(str(raw_params.price_mem))
    precise_price_step = Fraction(str(raw_params.price_step))

    # Normalize cost models to ledger order
    language_names = ("PlutusV1", "PlutusV2", "PlutusV3")
    raw_cost_models_attr = getattr(raw_params, "cost_models_raw", None)
    raw_cost_models = {}
    if raw_cost_models_attr:
        raw_cost_models = {
            language: list(values)
            for language, values in vars(raw_cost_models_attr).items()
            if isinstance(values, list)
        }

    normalized_cost_models = {}
    raw_cost_models_dict = (
        raw_params.cost_models.to_dict() if hasattr(raw_params.cost_models, "to_dict") else {}
    )
    for language_name in language_names:
        if language_name in raw_cost_models:
            normalized_cost_models[language_name] = {
                position: int(value)
                for position, value in enumerate(raw_cost_models[language_name])
            }
        elif language_name in raw_cost_models_dict:
            sorted_values = [value for _, value in sorted(raw_cost_models_dict[language_name].items())]
            normalized_cost_models[language_name] = {
                position: int(value)
                for position, value in enumerate(sorted_values)
            }

    current_params = chain_context.protocol_param

    if (
        current_params.price_mem != precise_price_mem
        or current_params.price_step != precise_price_step
        or (normalized_cost_models and current_params.cost_models != normalized_cost_models)
    ):
        chain_context._protocol_param = replace(
            current_params,
            price_mem=precise_price_mem,
            price_step=precise_price_step,
            cost_models=normalized_cost_models or current_params.cost_models,
        )


def load_wallet_from_mnemonic(mnemonic_path: str, network: Network) -> Tuple[ExtendedSigningKey, ExtendedVerificationKey, Address]:
    """
    Load or generate a wallet from mnemonic phrase.
    Returns ExtendedSigningKey (not PaymentSigningKey) as in off_chain code.
    
    Args:
        mnemonic_path: Path to mnemonic file
        network: Cardano network (mainnet/testnet/preview)
    
    Returns:
        Tuple of (signing_key, verification_key, address)
    """
    if os.path.exists(mnemonic_path):
        with open(mnemonic_path, 'r') as f:
            mnemonic_phrase = f.read().strip()
    else:
        # Generate new wallet
        mnemo = Mnemonic("english")
        mnemonic_phrase = mnemo.generate(strength=256)  # 24 words
        
        os.makedirs(os.path.dirname(mnemonic_path), exist_ok=True)
        with open(mnemonic_path, 'w') as f:
            f.write(mnemonic_phrase)
    
    # Derive keys using crypto module (same as off_chain)
    hdwallet = crypto.bip32.HDWallet.from_mnemonic(mnemonic_phrase)
    payment_hdwallet = hdwallet.derive_from_path("m/1852'/1815'/0'/0/0")
    staking_hdwallet = hdwallet.derive_from_path("m/1852'/1815'/0'/2/0")
    
    # Convert to ExtendedSigningKey
    payment_skey = ExtendedSigningKey.from_hdwallet(payment_hdwallet)
    staking_skey = ExtendedSigningKey.from_hdwallet(staking_hdwallet)
    
    # Get verification keys
    payment_vkey = payment_skey.to_verification_key()
    staking_vkey = staking_skey.to_verification_key()
    
    # Create address with both payment and staking parts
    address = Address(
        payment_part=payment_vkey.hash(),
        staking_part=staking_vkey.hash(),
        network=network
    )
    
    return payment_skey, payment_vkey, address


def load_policy_keys(skey_path: str, vkey_path: str) -> Tuple[PaymentSigningKey, PaymentVerificationKey]:
    """
    Load or create policy signing and verification keys
    
    Args:
        skey_path: Path to policy signing key file
        vkey_path: Path to policy verification key file
    
    Returns:
        Tuple of (signing_key, verification_key)
    """
    if os.path.exists(skey_path) and os.path.exists(vkey_path):
        skey = PaymentSigningKey.load(skey_path)
        vkey = PaymentVerificationKey.load(vkey_path)
    else:
        # Generate new policy keys
        key_pair = PaymentKeyPair.generate()
        skey = key_pair.signing_key
        vkey = key_pair.verification_key
        
        # Save keys
        os.makedirs(os.path.dirname(skey_path), exist_ok=True)
        skey.save(skey_path)
        vkey.save(vkey_path)
    
    return skey, vkey


def build_token_name(label: int, name: str) -> bytes:
    """
    Build CIP-68 token name using PPBL approach: string concatenation
    
    IMPORTANT: NOT using 4-byte label! Using string concat as in off_chain code.
    This is the approach that has been tested and works.
    
    Args:
        label: 100 or 222
        name: token name string
    
    Returns:
        bytes of full token name (e.g., "100MyNFT")
    """
    label_str = str(label)
    full_name = label_str + name
    return full_name.encode('utf-8')


def create_cip68_datum(metadata: dict) -> RawCBOR:
    """
    Create CIP-68 metadata datum from dictionary.
    
    NOTE: Cardano has 64-byte limit for bytestrings in PlutusData.
    This uses CBOR with CBORTag(121, [...]) as in off_chain code.
    
    Args:
        metadata: Dictionary containing NFT metadata
    
    Returns:
        RawCBOR datum
    """
    # Parse attributes - EXACTLY as in offchain code
    attributes: List[List[bytes]] = []
    if "attributes" in metadata and metadata["attributes"]:
        attrs = metadata["attributes"]
        print(f"🔍 DEBUG: attributes type: {type(attrs)}, count: {len(attrs) if isinstance(attrs, (list, dict)) else 0}")
        
        # Handle list format (preferred - same as offchain)
        if isinstance(attrs, list):
            for attr in attrs:
                if isinstance(attr, dict):
                    trait_type = attr.get("trait_type", "")
                    value = str(attr.get("value", ""))
                    # Truncate to 64 bytes (Cardano limit)
                    trait_bytes = trait_type.encode('utf-8')[:64]
                    value_bytes = value.encode('utf-8')[:64]
                    attributes.append([trait_bytes, value_bytes])
                    print(f"  ✓ Added attribute: {trait_type} = {value}")
        # Fallback: handle dict format for backward compatibility
        elif isinstance(attrs, dict):
            for key, value in attrs.items():
                trait_bytes = str(key).encode('utf-8')[:64]
                value_bytes = str(value).encode('utf-8')[:64]
                attributes.append([trait_bytes, value_bytes])
                print(f"  ✓ Added attribute (dict): {key} = {value}")
    
    print(f"✅ Final attributes list: {len(attributes)} items")
    
    # Parse files
    files = []
    if "files" in metadata and metadata["files"]:
        for f in metadata["files"]:
            if isinstance(f, str):
                files.append(f.encode('utf-8')[:64])
            elif isinstance(f, dict) and "src" in f:
                files.append(f["src"].encode('utf-8')[:64])
    
    # Truncate fields to 64 bytes (Cardano limit)
    name = metadata.get("name", "").encode('utf-8')[:64]
    image = metadata.get("image", "").encode('utf-8')[:64]
    description = metadata.get("description", "").encode('utf-8')[:64]
    media_type = metadata.get("media_type", "image/png").encode('utf-8')[:64]
    
    # Build CBOR: Constructor 0 (CBORTag 121)
    metadata_cbor = CBORTag(121, [
        name,
        image,
        description,
        attributes,
        media_type,
        files,
    ])
    
    cbor_bytes = cbor2.dumps(metadata_cbor)
    return RawCBOR(cbor_bytes)


def load_plutus_script(script_path: str) -> PlutusV3Script:
    """
    Load PlutusV3 script from file
    
    Args:
        script_path: Path to plutus.json file
    
    Returns:
        PlutusV3Script object
    """
    with open(script_path, 'r') as f:
        script_data = json.load(f)
    
    # Extract the validator script
    validator = script_data['validators'][0]
    script_cbor = validator['compiledCode']
    
    # Create PlutusV3Script
    script = PlutusV3Script(bytes.fromhex(script_cbor))
    
    return script


def apply_params_to_script(
    validator_title: str,
    policy_id_hex: str,
    plutus_file: str,
    contracts_dir: str
) -> PlutusV3Script:
    """
    Apply policy ID parameter to validator using Aiken CLI.
    This calls the actual aiken command as in off_chain code.
    
    Args:
        validator_title: e.g., "update_metadata.update_metadata.spend"
        policy_id_hex: Policy ID hex string (28 bytes)
        plutus_file: Path to plutus.json
        contracts_dir: Path to contracts directory
    
    Returns:
        Parameterized PlutusV3Script
    """
    # Parse validator title to get module and validator name
    parts = validator_title.split('.')
    if len(parts) < 2:
        raise ValueError(f"Invalid validator title '{validator_title}'")
    
    module_name = parts[0]
    validator_name = parts[1]
    
    # Encode policy ID as CBOR bytestring (not constructor!)
    policy_id_bytes = bytes.fromhex(policy_id_hex)
    param_cbor_hex = cbor2.dumps(policy_id_bytes).hex()
    
    # Temporary output file
    with tempfile.NamedTemporaryFile(mode='w', suffix='.json', delete=False) as tmp:
        tmp_path = tmp.name
    
    try:
        # Run aiken blueprint apply
        cmd = [
            'aiken',
            'blueprint',
            'apply',
            '-i', plutus_file,
            '-o', tmp_path,
            '-m', module_name,
            '-v', validator_name,
            param_cbor_hex,
        ]
        
        result = subprocess.run(
            cmd,
            cwd=contracts_dir,
            capture_output=True,
            text=True,
            check=False,
        )
        
        if result.returncode != 0:
            raise RuntimeError(
                f"Aiken blueprint apply failed:\n"
                f"Stdout: {result.stdout}\n"
                f"Stderr: {result.stderr}"
            )
        
        # Load parameterized script
        with open(tmp_path, 'r', encoding='utf-8') as f:
            blueprint = json.load(f)
        
        # Find the applied validator
        for validator in blueprint['validators']:
            if validator_title in validator['title']:
                cbor_hex = validator['compiledCode']
                return PlutusV3Script(bytes.fromhex(cbor_hex))
        
        raise ValueError(f"Validator '{validator_title}' not found after applying params")
        
    finally:
        Path(tmp_path).unlink(missing_ok=True)


def parse_metadata_from_datum(datum: PlutusData) -> Dict[str, Any]:
    """
    Parse metadata from PlutusData datum
    
    Args:
        datum: PlutusData containing metadata
    
    Returns:
        Dictionary of metadata
    """
    # Parse the datum back to dictionary
    # This is simplified - adjust based on your actual datum structure
    try:
        metadata = {}
        if hasattr(datum, 'metadata'):
            for key, value in datum.metadata.items():
                key_str = key.decode('utf-8') if isinstance(key, bytes) else str(key)
                value_str = value.decode('utf-8') if isinstance(value, bytes) else value
                metadata[key_str] = value_str
        return metadata
    except Exception:
        return {}


def get_network_from_string(network_str: str) -> Network:
    """
    Convert network string to Network enum
    
    Args:
        network_str: Network name (mainnet/testnet/preview)
    
    Returns:
        Network enum value
    """
    network_map = {
        'mainnet': Network.MAINNET,
        'testnet': Network.TESTNET,
        'preview': Network.TESTNET,  # Preview uses TESTNET network
    }
    return network_map.get(network_str.lower(), Network.TESTNET)
