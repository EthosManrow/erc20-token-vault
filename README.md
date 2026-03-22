# ERC-20 Token & Vault

A custom **ERC-20 token** (`EthosToken`) paired with a **Vault** contract where users can deposit tokens and earn mock yield calculated per block.

## Stack

| Layer | Tool |
|---|---|
| Language | Solidity 0.8.20 |
| Framework | Hardhat |
| Libraries | OpenZeppelin Contracts v5 |
| Network | Sepolia Testnet (configurable) |

## Project Structure

```
├── contracts/
│   ├── EthosToken.sol   # Standard ERC-20 with capped supply
│   └── Vault.sol        # Deposit/withdraw vault with mock yield
├── scripts/
│   └── deploy.js        # Deployment + vault seeding script
├── test/
│   └── Vault.test.js    # Full test suite
├── hardhat.config.js
└── package.json
```

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Compile contracts
npm run compile

# 3. Run tests
npm test

# 4. Deploy to Sepolia (requires .env configuration)
cp .env.example .env
# Edit .env with your RPC_URL and PRIVATE_KEY
npm run deploy:sepolia
```

## How It Works

### EthosToken
- Standard ERC-20 built on OpenZeppelin.
- Fixed max supply of **1,000,000 ETHOS** minted to the deployer.

### Vault
1. User **approves** the Vault to spend their tokens.
2. User calls **`deposit(amount)`** to lock tokens.
3. Yield accrues at **0.1% per block** (mock rate for demonstration).
4. User calls **`withdraw()`** to reclaim principal + yield.

### Security
- Uses OpenZeppelin's `SafeERC20` for safe token transfers.
- Protected by `ReentrancyGuard` to prevent re-entrancy attacks.
- Follows the checks-effects-interactions pattern.

## License

MIT
