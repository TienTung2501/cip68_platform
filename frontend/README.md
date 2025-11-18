# Moderntensor Explorer(ModernHub)

**Moderntensor Explorer(ModernHub)** is a web-based interface for scanning and monitoring all on-chain data related to our decentralized model training system. Think of it as a custom blockchain explorer, purpose-built for the Moderntensor network.

It allows users to explore all parameters related to the decentralized AI model training process( performance, state, and structure of subnets, validators, and miners in real time, based on on-chain metrics.)

---

## 🔍 Key Features

- **Real-time network overview**
  - All parameters related to the decentralized AI model training process
  - Total miners, validators, and subnets(Detail info)
  - Total staked assets (CORE, BTC, etc.)
  - Total rewards distributed
  - ....

- **Subnet explorer**
  - View metadata: name, version, capacity limits, etc.
  - See dynamic data: performance metrics, total stake
  - Validators, Miner and detail of its

- **Validator & miner details**
  - Owner address, trust score, performance history
  - Reward accumulation and staking activity

- **Reward distribution insights**
  - See how rewards are distributed across roles and epochs
  - Visual performance comparisons between nodes

- **Smart contract integration**
  - Fetches all data from Moderntensor's on-chain contracts

---

## ⚙️ Tech Stack

- **Frontend**: React + TailwindCSS
- **Blockchain Interaction**: Ethers.js (v6)
- **Build Tool**: Next.js (depending on project)
- **Data Source**: On-chain contracts via `readContract`

---

## 🧪 Running Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev
