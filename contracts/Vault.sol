// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Vault
 * @notice A simple yield vault where users deposit an ERC-20 token and earn
 *         a fixed mock yield calculated per block.
 *
 * @dev This is an educational contract. The "yield" is a deterministic
 *      calculation based on blocks elapsed — no external funding source.
 *
 * Flow:
 *   1. User approves the Vault to spend their tokens.
 *   2. User calls deposit(amount).
 *   3. Yield accrues every block at YIELD_RATE_PER_BLOCK basis points.
 *   4. User calls withdraw() to reclaim principal + accrued yield.
 */
contract Vault is ReentrancyGuard {
    using SafeERC20 for IERC20;

    // --- Types ---

    struct DepositInfo {
        uint256 amount;       // Principal deposited.
        uint256 depositBlock; // Block number at time of deposit.
    }

    // --- State ---

    /// @notice The ERC-20 token accepted by this vault.
    IERC20 public immutable token;

    /// @notice Mock yield rate: basis points earned per block (100 = 1%).
    uint256 public constant YIELD_RATE_PER_BLOCK = 10; // 0.1% per block

    /// @notice Tracks each user's deposit.
    mapping(address => DepositInfo) public deposits;

    // --- Events ---

    event Deposited(address indexed user, uint256 amount, uint256 block_);
    event Withdrawn(address indexed user, uint256 principal, uint256 yield_);

    // --- Constructor ---

    /**
     * @param _token Address of the ERC-20 token this vault accepts.
     */
    constructor(address _token) {
        require(_token != address(0), "Vault: zero token address");
        token = IERC20(_token);
    }

    // --- External Functions ---

    /**
     * @notice Deposit tokens into the vault.
     * @param _amount The number of tokens to deposit (must be > 0).
     *
     * Requirements:
     *   - Caller must have approved this contract for at least `_amount`.
     *   - Caller must not already have an active deposit.
     */
    function deposit(uint256 _amount) external nonReentrant {
        require(_amount > 0, "Vault: zero amount");
        require(deposits[msg.sender].amount == 0, "Vault: existing deposit");

        // Transfer tokens from the user to this contract.
        token.safeTransferFrom(msg.sender, address(this), _amount);

        // Record the deposit.
        deposits[msg.sender] = DepositInfo({
            amount: _amount,
            depositBlock: block.number
        });

        emit Deposited(msg.sender, _amount, block.number);
    }

    /**
     * @notice Withdraw the full principal plus accrued mock yield.
     *
     * @dev The vault must hold enough tokens to cover the yield.
     *      In production, yield would come from an external source
     *      (lending, staking rewards, etc.).
     */
    function withdraw() external nonReentrant {
        DepositInfo memory info = deposits[msg.sender];
        require(info.amount > 0, "Vault: no deposit");

        uint256 yield_ = calculateYield(msg.sender);
        uint256 total = info.amount + yield_;

        // Clear the deposit before transferring (checks-effects-interactions).
        delete deposits[msg.sender];

        token.safeTransfer(msg.sender, total);

        emit Withdrawn(msg.sender, info.amount, yield_);
    }

    // --- View Functions ---

    /**
     * @notice Calculate the mock yield accrued for a given user.
     * @param _user The depositor's address.
     * @return yield_ The accrued yield in token units.
     */
    function calculateYield(address _user) public view returns (uint256 yield_) {
        DepositInfo memory info = deposits[_user];
        if (info.amount == 0) return 0;

        uint256 blocksElapsed = block.number - info.depositBlock;

        // yield = principal * blocksElapsed * rate / 10000
        yield_ = (info.amount * blocksElapsed * YIELD_RATE_PER_BLOCK) / 10_000;
    }

    /**
     * @notice Returns the vault's total token balance.
     */
    function vaultBalance() external view returns (uint256) {
        return token.balanceOf(address(this));
    }
}
