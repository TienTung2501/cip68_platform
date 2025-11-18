"""
Configuration management for FastAPI Backend
Loads environment variables and provides configuration settings
"""

from pydantic_settings import BaseSettings
from typing import List, Union
from pydantic import field_validator
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""
    
    # Cardano Network
    cardano_network: str = "preview"
    blockfrost_project_id: str
    
    # Wallet Paths (for backend signing if needed)
    issuer_mnemonic_path: str = "../off_chain/wallets/issuer.mnemonic"
    user_mnemonic_path: str = "../off_chain/wallets/user.mnemonic"
    
    # Policy Paths
    policy_skey_path: str = "../off_chain/policy/policy.skey"
    policy_vkey_path: str = "../off_chain/policy/policy.vkey"
    
    # Validator Script Path
    validator_script_path: str = "../contracts/plutus.json"
    validator_script_title: str = "update_metadata.update_metadata.spend"
    
    # Server Configuration
    host: str = "0.0.0.0"
    port: int = 8000
    reload: bool = True
    
    # CORS
    allowed_origins: Union[List[str], str] = ["http://localhost:3000", "http://127.0.0.1:3000"]
    
    @field_validator('allowed_origins', mode='before')
    @classmethod
    def parse_origins(cls, v):
        """Parse comma-separated string or list"""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(',')]
        return v
    
    # CIP-68 Token Labels
    reference_token_label: int = 100
    user_token_label: int = 222
    
    class Config:
        env_file = ".env"
        case_sensitive = False


# Global settings instance
settings = Settings()


def get_settings() -> Settings:
    """Dependency injection for settings"""
    return settings
