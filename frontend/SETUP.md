# CIP-68 Frontend Setup Guide

Quick guide to run the CIP-68 frontend application.

## ⚡ Quick Start

```bash
# 1. Navigate to frontend directory
cd frontend

# 2. Install dependencies
npm install

# 3. Create environment file
cp .env.example .env.local

# 4. Edit .env.local with your configuration
# (Or it will use parent directory .env)

# 5. Start development server
npm run dev

# 6. Open browser
# http://localhost:3000
```

## 📝 Environment Variables

Create `.env.local` in frontend directory:

```env
# Optional - defaults to ../off_chain
PYTHON_SCRIPTS_DIR=../off_chain

# Network configuration (uses parent .env by default)
NEXT_PUBLIC_NETWORK=preview
```

## 🎯 Available Scripts

```bash
npm run dev      # Start development server (port 3000)
npm run build    # Build for production
npm run start    # Start production server
npm run lint     # Run ESLint
```

## 🔧 Prerequisites Checklist

- [x] Node.js 18+ installed
- [x] Python 3.10+ with PyCardano
- [x] Backend Python scripts configured (../off_chain)
- [x] Blockfrost API key in parent .env
- [x] Wallets funded on Preview testnet

## 🌐 Pages Overview

| Page | URL | Description |
|------|-----|-------------|
| **Home** | `/` | Overview and navigation |
| **Mint** | `/mint` | Create new NFT |
| **Query** | `/query` | View NFT metadata |
| **Update** | `/update` | Modify NFT |
| **Burn** | `/burn` | Destroy NFT |

## 🎨 UI Components

All components built with:
- **Tailwind CSS** for styling
- **Radix UI** for primitives
- **Lucide React** for icons
- **shadcn/ui** patterns

## 🚨 Common Issues

### Port Already in Use

```bash
# Kill process on port 3000
npx kill-port 3000

# Or use different port
PORT=3001 npm run dev
```

### Python Script Not Found

Check `PYTHON_SCRIPTS_DIR` in `.env.local` points to correct directory:

```env
PYTHON_SCRIPTS_DIR=../off_chain
```

### API Errors

1. Verify Python environment: `python --version`
2. Check off_chain/.env configuration
3. Ensure wallets are funded
4. Review terminal output for Python errors

## 📖 Documentation

See `FRONTEND_README.md` for complete documentation including:
- Detailed architecture
- Component customization
- API integration guide
- Troubleshooting

## 🎓 Educational Purpose

This frontend is part of a CIP-68 educational project demonstrating:
- Dynamic NFT metadata on Cardano
- PlutusV3 validator interaction
- PyCardano off-chain implementation
- Full-stack Web3 application

---

**Need Help?** Check the main README.md or QUICKSTART.md in project root.
