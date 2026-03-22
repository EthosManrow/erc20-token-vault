const { expect } = require("chai");
const { ethers } = require("hardhat");

/**
 * @notice Tests for EthosToken and Vault contracts.
 */
describe("ERC-20 Token & Vault", function () {
  let token, vault;
  let owner, alice;

  beforeEach(async function () {
    [owner, alice] = await ethers.getSigners();

    // Deploy the token — full supply goes to owner.
    const EthosToken = await ethers.getContractFactory("EthosToken");
    token = await EthosToken.deploy(owner.address);
    await token.waitForDeployment();

    // Deploy the vault pointing at the token.
    const Vault = await ethers.getContractFactory("Vault");
    vault = await Vault.deploy(await token.getAddress());
    await vault.waitForDeployment();

    // Seed the vault with 100k tokens so it can pay yield.
    await token.transfer(await vault.getAddress(), ethers.parseEther("100000"));

    // Give Alice 1,000 tokens to work with.
    await token.transfer(alice.address, ethers.parseEther("1000"));
  });

  describe("EthosToken", function () {
    it("should have the correct name and symbol", async function () {
      expect(await token.name()).to.equal("EthosToken");
      expect(await token.symbol()).to.equal("ETHOS");
    });

    it("should mint MAX_SUPPLY to the owner", async function () {
      const maxSupply = await token.MAX_SUPPLY();
      const totalSupply = await token.totalSupply();
      expect(totalSupply).to.equal(maxSupply);
    });
  });

  describe("Vault", function () {
    it("should accept deposits", async function () {
      const depositAmount = ethers.parseEther("500");

      // Alice approves and deposits.
      await token.connect(alice).approve(await vault.getAddress(), depositAmount);
      await vault.connect(alice).deposit(depositAmount);

      const deposit = await vault.deposits(alice.address);
      expect(deposit.amount).to.equal(depositAmount);
    });

    it("should reject zero-amount deposits", async function () {
      await expect(
        vault.connect(alice).deposit(0)
      ).to.be.revertedWith("Vault: zero amount");
    });

    it("should reject duplicate deposits", async function () {
      const amount = ethers.parseEther("100");
      await token.connect(alice).approve(await vault.getAddress(), amount);
      await vault.connect(alice).deposit(amount);

      // Second deposit should fail.
      await token.connect(alice).approve(await vault.getAddress(), amount);
      await expect(
        vault.connect(alice).deposit(amount)
      ).to.be.revertedWith("Vault: existing deposit");
    });

    it("should calculate yield based on blocks elapsed", async function () {
      const depositAmount = ethers.parseEther("1000");

      await token.connect(alice).approve(await vault.getAddress(), depositAmount);
      await vault.connect(alice).deposit(depositAmount);

      // Mine 10 blocks to simulate time passing.
      await hre.network.provider.send("hardhat_mine", ["0xa"]);

      const yield_ = await vault.calculateYield(alice.address);
      // Expected: 1000e18 * 10 blocks * 10 / 10000 = 1e18 (1 token)
      expect(yield_).to.equal(ethers.parseEther("1"));
    });

    it("should return principal + yield on withdrawal", async function () {
      const depositAmount = ethers.parseEther("1000");

      await token.connect(alice).approve(await vault.getAddress(), depositAmount);
      await vault.connect(alice).deposit(depositAmount);

      // Mine 10 blocks.
      await hre.network.provider.send("hardhat_mine", ["0xa"]);

      const balanceBefore = await token.balanceOf(alice.address);
      await vault.connect(alice).withdraw();
      const balanceAfter = await token.balanceOf(alice.address);

      // Alice should have received back more than she deposited.
      expect(balanceAfter).to.be.greaterThan(balanceBefore + depositAmount);
    });

    it("should reject withdrawal with no deposit", async function () {
      await expect(
        vault.connect(alice).withdraw()
      ).to.be.revertedWith("Vault: no deposit");
    });
  });
});
