# CIP-68 Dynamic NFT Frontend

Modern Next.js frontend for interacting with CIP-68 NFTs on Cardano blockchain.

## 🎯 Features

- **Mint NFT**: Create new CIP-68 token pairs with rich metadata
- **Query NFT**: Retrieve and decode NFT metadata from blockchain
- **Update NFT**: Modify NFT metadata through validator script
- **Burn NFT**: Permanently destroy both reference and user tokens

## 🛠️ Technology Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + shadcn/ui
- **Icons**: Lucide React
- **Backend**: Next.js API Routes → Python scripts

## 📁 Project Structure

```
frontend/
├── app/
│   ├── page.tsx              # Homepage
│   ├── layout.tsx            # Root layout
│   ├── mint/page.tsx         # Mint NFT page
│   ├── query/page.tsx        # Query NFT page
│   ├── update/page.tsx       # Update NFT page
│   ├── burn/page.tsx         # Burn NFT page
│   └── api/                  # API routes
│       ├── mint/route.ts
│       ├── query/route.ts
│       ├── update/route.ts
│       └── burn/route.ts
├── components/
│   └── ui/                   # Reusable UI components
│       ├── card.tsx
│       ├── button.tsx
│       ├── input.tsx
│       ├── textarea.tsx
│       ├── label.tsx
│       └── badge.tsx
├── lib/
│   ├── utils.ts              # Utility functions
│   └── python-helper.ts      # Python script execution helper
└── public/                   # Static assets
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- Python 3.10+ with PyCardano
- Cardano Preview testnet access
- Blockfrost API key

### Installation

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   # or
   pnpm install
   ```

2. **Configure environment**:
   
   Create `.env.local` file:
   ```env
   # Backend Python scripts directory
   PYTHON_SCRIPTS_DIR=../off_chain
   
   # Network configuration (inherited from parent .env)
   NETWORK=preview
   BLOCKFROST_PROJECT_ID=your_project_id_here
   ```

3. **Run development server**:
   ```bash
   npm run dev
   ```

4. **Open browser**:
   ```
   http://localhost:3000
   ```

## 📖 Usage

### Mint NFT

1. Navigate to `/mint`
2. Fill in NFT details:
   - Name (required)
   - Image URL (IPFS or HTTPS)
   - Description
   - Attributes (optional)
3. Click "Mint NFT"
4. Wait for transaction confirmation

### Query NFT

1. Navigate to `/query`
2. Enter:
   - Policy ID (from mint output)
   - Token Name
3. Click "Query NFT"
4. View decoded metadata

### Update NFT

1. Navigate to `/update`
2. Enter NFT identification
3. Provide new metadata
4. Click "Update NFT"
5. Requires user token (222) ownership

### Burn NFT

1. Navigate to `/burn`
2. Enter NFT details
3. Type "BURN" to confirm
4. Permanent action - cannot be undone

## 🔌 API Integration

Frontend communicates with Python backend via Next.js API routes:

```typescript
// Example: Mint NFT
const response = await fetch('/api/mint', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: "MyNFT",
    image: "ipfs://...",
    description: "...",
    attributes: [...]
  })
})
```

API routes execute Python scripts:
- `/api/mint` → `mint_nft.py`
- `/api/query` → `query_nft.py`
- `/api/update` → `update_nft.py`
- `/api/burn` → `burn_nft.py`

## 🎨 Customization

### Theme

Edit `app/globals.css` for color scheme:

```css
:root {
  --primary: 158 64% 52%; /* #16C784 Green */
  --background: 0 0% 100%;
  --foreground: 222 84% 4.9%;
  /* ... */
}

.dark {
  --primary: 158 64% 52%;
  --background: 0 0% 7%;
  --foreground: 0 0% 92%;
  /* ... */
}
```

### Components

All UI components in `components/ui/` are based on shadcn/ui and fully customizable.

## 🐛 Troubleshooting

### Python Script Errors

**Issue**: API returns error calling Python script

**Solution**: 
- Verify Python environment is activated
- Check `PYTHON_SCRIPTS_DIR` in `.env.local`
- Ensure all Python dependencies installed
- Check off_chain/.env configuration

### CORS Issues

**Issue**: API requests blocked

**Solution**: 
- Verify Next.js is running on `http://localhost:3000`
- Check browser console for specific errors

### Transaction Failures

**Issue**: NFT operations fail

**Solution**:
- Verify wallet has sufficient ADA
- Check Blockfrost API key is valid
- Ensure Preview testnet is accessible
- Review Python script output in terminal

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [CIP-68 Standard](https://cips.cardano.org/cip/CIP-0068)
- [PyCardano Docs](https://pycardano.readthedocs.io/)
- [Aiken Language](https://aiken-lang.org/)
- [Radix UI](https://www.radix-ui.com/)

## 🤝 Contributing

This is an educational project. Feel free to:
- Report issues
- Suggest improvements
- Add features
- Improve documentation

## 📄 License

MIT License - Educational Demo Project

## 🌟 Acknowledgments

- Built with [shadcn/ui](https://ui.shadcn.com/)
- Powered by [PyCardano](https://github.com/Python-Cardano/pycardano)
- Smart contracts in [Aiken](https://aiken-lang.org/)
- Icons by [Lucide](https://lucide.dev/)

---

**Educational Demo** • Built for learning CIP-68 on Cardano • Preview Testnet Only
