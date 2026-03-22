/**
 * @file deploy.js
 * @notice Deploys EthosToken and Vault, then seeds the vault with
 *         reserve tokens so it can pay out yield.
 *
 * Usage:
 *   npx hardhat run scripts/deploy.js --network sepolia
 */

const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  // --- 1. Deploy EthosToken ---
  console.log("\n1. Deploying EthosToken...");
  const EthosToken = await ethers.getContractFactory("EthosToken");
  const token = await EthosToken.deploy(deployer.address);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`   EthosToken deployed to: ${tokenAddress}`);

  // --- 2. Deploy Vault ---
  console.log("\n2. Deploying Vault...");
  const Vault = await ethers.getContractFactory("Vault");
  const vault = await Vault.deploy(tokenAddress);
  await vault.waitForDeployment();
  const vaultAddress = await vault.getAddress();
  console.log(`   Vault deployed to: ${vaultAddress}`);

  // --- 3. Seed the vault with reserve tokens for yield payouts ---
  const reserveAmount = ethers.parseEther("100000"); // 100k tokens
  console.log("\n3. Seeding vault with 100,000 ETHOS for yield reserves...");
  const tx = await token.transfer(vaultAddress, reserveAmount);
  await tx.wait();

  const vaultBalance = await token.balanceOf(vaultAddress);
  console.log(
    `   Vault balance: ${ethers.formatEther(vaultBalance)} ETHOS`
  );

  console.log("\nDeployment complete.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
