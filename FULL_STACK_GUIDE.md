# CIP-68 NFT Platform - Complete Implementation Guide

## 📚 Overview

This is a **full-stack educational platform** for teaching **PyCardano** and **CIP-68 NFT implementation** on the Cardano blockchain. The platform features:

- **FastAPI Backend** - Pure PyCardano business logic
- **Next.js Frontend** - Wallet integration with CIP-30 standard
- **Smart Contracts** - Aiken PlutusV3 validators
- **Complete NFT Lifecycle** - Mint, Query, Update, Burn operations

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (Next.js)                      │
│  - Wallet Connection (Nami/Eternl/Lace)                     │
│  - Portfolio Page (My NFTs)                                  │
│  - Action Dialogs (View/Update/Burn)                        │
└────────────────────┬────────────────────────────────────────┘
                     │ REST API (JSON)
┌────────────────────▼────────────────────────────────────────┐
│                  Backend (FastAPI + PyCardano)               │
│  - NFT Service Layer                                         │
│  - Transaction Building                                      │
│  - Blockchain Queries                                        │
└────────────────────┬────────────────────────────────────────┘
                     │ PyCardano
┌────────────────────▼────────────────────────────────────────┐
│              Cardano Blockchain (Preview Testnet)           │
│  - Native Script Minting                                     │
│  - PlutusV3 Validator                                       │
│  - Blockfrost API                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- **Python 3.10+**
- **Node.js 18+** 
- **Blockfrost API Key** ([Get one here](https://blockfrost.io))
- **Cardano Wallet** (Nami/Eternl/Lace) with Preview Testnet

### Backend Setup

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env and add your BLOCKFROST_PROJECT_ID

# Run backend server
python main.py
```

Backend will run on `http://localhost:8000`

**API Documentation**: http://localhost:8000/docs

### Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.local.example .env.local
# Edit .env.local if needed (default connects to localhost:8000)

# Run development server
npm run dev
```

Frontend will run on `http://localhost:3000`

---

## 📖 Backend API Endpoints

### 1. Mint NFT
```http
POST /api/nft/mint
Content-Type: application/json

{
  "name": "DragonNFT",
  "image": "ipfs://...",
  "description": "A legendary dragon",
  "attributes": {
    "power": 100,
    "rarity": "legendary"
  },
  "user_address": "addr_test1..."
}
```

**Teaching Points**:
- Creates two tokens: reference (100) and user (222)
- Reference token sent to validator with metadata datum
- User token sent to owner's address
- Uses PyCardano `TransactionBuilder`
- Native script minting with policy keys

### 2. Query NFT
```http
POST /api/nft/query
Content-Type: application/json

{
  "policy_id": "abc123...",
  "token_name": "DragonNFT"
}
```

**Teaching Points**:
- Queries validator address for reference token
- Extracts metadata from UTxO datum
- Uses `BlockFrostChainContext` for blockchain queries
- Demonstrates CIP-68 token structure

### 3. Update NFT
```http
POST /api/nft/update
Content-Type: application/json

{
  "policy_id": "abc123...",
  "token_name": "DragonNFT",
  "new_metadata": {
    "name": "Updated Dragon",
    "image": "ipfs://new...",
    "power": 150
  },
  "user_address": "addr_test1..."
}
```

**Teaching Points**:
- Spends reference token from validator
- Verifies user token ownership
- Creates new datum with updated metadata
- Sends reference token back to validator
- PlutusV3 script execution with redeemer

### 4. Burn NFT
```http
POST /api/nft/burn
Content-Type: application/json

{
  "policy_id": "abc123...",
  "token_name": "DragonNFT",
  "user_address": "addr_test1..."
}
```

**Teaching Points**:
- Burns both tokens (100 and 222)
- Spends reference token from validator
- Spends user token from owner
- Negative minting (burning)
- Requires policy key signing

### 5. List Wallet NFTs
```http
GET /api/wallet/{address}/nfts
```

**Teaching Points**:
- Queries all UTxOs for wallet address
- Filters for CIP-68 user tokens (label 222)
- Batch blockchain queries
- Token identification by label prefix

---

## 🎨 Frontend Features

### Wallet Connection
- **CIP-30 Standard** - Compatible with all major Cardano wallets
- **Auto-detection** - Finds installed wallet extensions
- **Network Check** - Ensures Preview Testnet
- **Persistent Connection** - Remembers last connected wallet

### Portfolio Page (`/portfolio`)
- **Grid View** - Displays all CIP-68 NFTs owned by connected wallet
- **Search & Filter** - Find NFTs by name or token
- **Real-time Updates** - Refresh button to sync with blockchain
- **Action Dialogs**:
  - **View Details** - Full metadata and technical info
  - **Update Metadata** - Edit NFT properties
  - **Burn NFT** - Permanent destruction with confirmation

### User Flow
1. **Connect Wallet** → Choose Nami/Eternl/Lace
2. **View Portfolio** → See all your CIP-68 NFTs
3. **Take Actions** → Update or burn NFTs directly from UI
4. **Sign Transaction** → Wallet prompts for signature
5. **Confirmation** → Transaction submitted to blockchain

---

## 🧪 Testing Guide

### 1. Get Preview Testnet ADA
Visit: https://docs.cardano.org/cardano-testnet/tools/faucet/

### 2. Mint Test NFT
```bash
# Backend must be running
cd off_chain
python mint_nft.py --name "TestNFT" --metadata-file ../examples/metadata-dragon.json
```

### 3. Connect Wallet
- Open `http://localhost:3000`
- Click "Connect Wallet"
- Choose your wallet and approve connection

### 4. View in Portfolio
- Navigate to "My NFTs"
- Your minted NFT should appear

### 5. Test Update
- Click "Update" on your NFT
- Modify metadata
- Confirm transaction in wallet

### 6. Test Burn
- Click burn icon
- Type "BURN" to confirm
- Sign transaction

---

## 🎓 Teaching Points & Learning Objectives

### PyCardano Concepts Covered

1. **Wallet Management**
   - HD wallet generation from mnemonic
   - Key derivation paths
   - Address generation

2. **Transaction Building**
   - `TransactionBuilder` usage
   - Input selection
   - Output creation
   - Change calculation

3. **Native Assets**
   - Minting policy
   - Token names with CIP-68 labels
   - `MultiAsset` construction

4. **Smart Contracts**
   - PlutusV3 script loading
   - Validator address generation
   - Datum creation and attachment
   - Redeemer usage
   - Script input spending

5. **Blockchain Queries**
   - `BlockFrostChainContext` setup
   - UTxO queries
   - Asset filtering
   - Address balance checking

6. **CIP-68 Standard**
   - Reference token (label 100)
   - User token (label 222)
   - Metadata datum structure
   - Dynamic metadata updates

### Code Architecture Lessons

1. **Service Layer Pattern** - Separation of concerns
2. **REST API Design** - Clean endpoint structure
3. **Error Handling** - Try/catch and proper error messages
4. **Type Safety** - Pydantic models for validation
5. **Configuration Management** - Environment variables

---

## 🔧 Configuration Files

### Backend `.env`
```env
CARDANO_NETWORK=preview
BLOCKFROST_PROJECT_ID=your_project_id_here
ISSUER_MNEMONIC_PATH=../off_chain/wallets/issuer.mnemonic
POLICY_SKEY_PATH=../off_chain/policy/policy.skey
POLICY_VKEY_PATH=../off_chain/policy/policy.vkey
VALIDATOR_SCRIPT_PATH=../contracts/plutus.json
ALLOWED_ORIGINS=http://localhost:3000
```

### Frontend `.env.local`
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_CARDANO_NETWORK=preview
```

---

## 📂 Project Structure

```
cip68_example_implement/
├── backend/                    # FastAPI Backend
│   ├── main.py                # Application entry point
│   ├── config.py              # Configuration management
│   ├── requirements.txt       # Python dependencies
│   ├── models/
│   │   └── schemas.py         # Pydantic request/response models
│   ├── routes/
│   │   ├── mint.py           # Mint endpoint
│   │   ├── query.py          # Query endpoint
│   │   ├── update.py         # Update endpoint
│   │   ├── burn.py           # Burn endpoint
│   │   └── wallet.py         # Wallet NFT listing
│   ├── services/
│   │   └── nft_service.py    # Core PyCardano logic
│   └── utils/
│       └── helpers.py         # Utility functions
│
├── frontend/                   # Next.js Frontend
│   ├── app/
│   │   ├── layout.tsx         # Root layout with providers
│   │   ├── page.tsx           # Homepage
│   │   ├── portfolio/
│   │   │   └── page.tsx       # My NFTs page
│   │   ├── mint/
│   │   ├── query/
│   │   ├── update/
│   │   └── burn/
│   ├── components/
│   │   ├── header.tsx         # Header with wallet button
│   │   ├── footer.tsx         # Footer
│   │   ├── wallet-connect-button.tsx
│   │   ├── nft-details-dialog.tsx
│   │   ├── update-nft-dialog.tsx
│   │   └── burn-nft-dialog.tsx
│   ├── contexts/
│   │   └── wallet-context.tsx # Wallet state management
│   ├── types/
│   │   ├── wallet.ts          # Wallet types (CIP-30)
│   │   └── api.ts             # Backend API types
│   └── lib/
│
├── contracts/                  # Aiken Smart Contracts
│   ├── aiken.toml
│   ├── plutus.json            # Compiled validator
│   └── validators/
│       └── update_metadata.ak # PlutusV3 validator
│
└── off_chain/                  # Original Python scripts
    ├── mint_nft.py
    ├── query_nft.py
    ├── update_nft.py
    ├── burn_nft.py
    └── config.py
```

---

## 🐛 Troubleshooting

### Backend Issues

**Import Error: "pycardano not found"**
```bash
pip install pycardano blockfrost-python
```

**Blockfrost Error: "Invalid project ID"**
- Check `.env` file has correct `BLOCKFROST_PROJECT_ID`
- Ensure using Preview network project ID

**Transaction Error: "Insufficient funds"**
- Issuer wallet needs Preview testnet ADA
- Get funds from faucet

### Frontend Issues

**Wallet Not Detected**
- Install Nami, Eternl, or Lace extension
- Refresh page after installation

**Network Error: "Failed to connect to backend"**
- Ensure backend is running on port 8000
- Check `NEXT_PUBLIC_API_URL` in `.env.local`

**Wrong Network**
- Switch wallet to Preview Testnet
- Restart wallet extension

---

## 📚 Additional Resources

- **CIP-68 Standard**: https://cips.cardano.org/cips/cip68/
- **PyCardano Docs**: https://pycardano.readthedocs.io/
- **Aiken Language**: https://aiken-lang.org/
- **Cardano Docs**: https://docs.cardano.org/
- **Blockfrost API**: https://docs.blockfrost.io/

---

## 🎯 Next Steps for Students

1. **Understand CIP-68** - Read the standard specification
2. **Explore PyCardano** - Study the service layer code
3. **Test Transactions** - Mint, update, burn NFTs
4. **Customize Metadata** - Add your own attributes
5. **Extend Features** - Add batch operations, IPFS upload, etc.
6. **Deploy to Mainnet** - Change network config (not recommended for learning)

---

## 📝 License

MIT License - Educational Purpose

---

## 👥 Support

For questions about this implementation:
- Review the code comments
- Check PyCardano documentation
- Test on Preview Testnet first
- Ask in Cardano developer communities

**Happy Learning! 🚀**
