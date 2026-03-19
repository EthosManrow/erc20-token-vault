// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EthosToken
 * @notice A standard ERC-20 token with a capped supply and owner-only minting.
 * @dev Built on OpenZeppelin's audited ERC20 and Ownable contracts.
 */
contract EthosToken is ERC20, Ownable {
    /// @notice Maximum supply: 1,000,000 tokens (with 18 decimals).
    uint256 public constant MAX_SUPPLY = 1_000_000 * 1e18;

    /**
     * @param _initialOwner The address that will own the contract and receive
     *        the initial supply.
     */
    constructor(address _initialOwner)
        ERC20("EthosToken", "ETHOS")
        Ownable(_initialOwner)
    {
        // Mint the full initial supply to the owner.
        _mint(_initialOwner, MAX_SUPPLY);
    }
}
