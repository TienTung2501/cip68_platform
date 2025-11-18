# Backend Setup Instructions

## Prerequisites

- Python 3.10 or higher
- pip (Python package manager)
- Blockfrost API key for Preview Testnet

## Installation Steps

### 1. Navigate to Backend Directory

```bash
cd backend
```

### 2. Create Virtual Environment

**On Windows:**
```bash
python -m venv venv
venv\Scripts\activate
```

**On macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Copy the example env file:
```bash
cp .env.example .env
```

Edit `.env` and configure:
```env
# Required: Get from https://blockfrost.io
BLOCKFROST_PROJECT_ID=preview_your_project_id_here

# Optional: Customize if needed
CARDANO_NETWORK=preview
HOST=0.0.0.0
PORT=8000
```

### 5. Verify Setup

Check that all imports work:
```bash
python -c "import pycardano; import fastapi; print('✅ All dependencies installed')"
```

### 6. Run Backend Server

```bash
python main.py
```

You should see:
```
🚀 Starting CIP-68 NFT Backend Server...
📡 Network: preview
🔗 Blockfrost Project ID: preview12...
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### 7. Test API

Open your browser and visit:
- **API Docs**: http://localhost:8000/docs
- **Health Check**: http://localhost:8000/health

## Project Structure

```
backend/
├── main.py              # FastAPI app entry point
├── config.py            # Configuration settings
├── requirements.txt     # Python dependencies
├── .env                # Environment variables (create this)
├── .env.example        # Environment template
├── models/
│   └── schemas.py      # Pydantic models
├── routes/
│   ├── mint.py         # POST /api/nft/mint
│   ├── query.py        # POST /api/nft/query
│   ├── update.py       # POST /api/nft/update
│   ├── burn.py         # POST /api/nft/burn
│   └── wallet.py       # GET /api/wallet/{address}/nfts
├── services/
│   └── nft_service.py  # PyCardano business logic
└── utils/
    └── helpers.py      # Helper functions
```

## API Endpoints

All endpoints documented at: http://localhost:8000/docs

### Main Endpoints:

1. **Mint NFT**: `POST /api/nft/mint`
2. **Query NFT**: `POST /api/nft/query`
3. **Update NFT**: `POST /api/nft/update`
4. **Burn NFT**: `POST /api/nft/burn`
5. **List Wallet NFTs**: `GET /api/wallet/{address}/nfts`

## Troubleshooting

### Import Errors

If you see `ModuleNotFoundError`:
```bash
pip install --upgrade pip
pip install -r requirements.txt --force-reinstall
```

### Blockfrost Connection Issues

- Verify your API key is correct
- Check you're using Preview network key
- Test at: https://blockfrost.io/dashboard

### Port Already in Use

Change port in `.env`:
```env
PORT=8001
```

### Permission Errors on Windows

Run Command Prompt as Administrator

## Development Tips

### Auto-reload on Code Changes

The server runs with `reload=True` by default. Any code changes will automatically restart the server.

### View Logs

All logs print to console. For more detailed logs, add:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

### Test with cURL

```bash
# Test health endpoint
curl http://localhost:8000/health

# Test mint endpoint
curl -X POST http://localhost:8000/api/nft/mint \
  -H "Content-Type: application/json" \
  -d '{
    "name": "TestNFT",
    "image": "ipfs://test",
    "description": "Test description",
    "attributes": {},
    "user_address": "addr_test1..."
  }'
```

## Next Steps

1. ✅ Backend running on port 8000
2. 📱 Set up Frontend (see frontend/README.md)
3. 🔗 Connect wallet in frontend
4. 🎨 Mint your first NFT!

## Support

If you encounter issues:
1. Check Python version: `python --version` (should be 3.10+)
2. Check pip version: `pip --version`
3. Verify virtual environment is activated
4. Review error messages in console
5. Check FULL_STACK_GUIDE.md for detailed help
