const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ICO", function () {
  let Token, token, ICO, ico, owner, investor;

  beforeEach(async function () {
    [owner, investor] = await ethers.getSigners();

    Token = await ethers.getContractFactory("MyToken");
    token = await Token.deploy(ethers.utils.parseEther("1000000"));
    await token.deployed();

    ICO = await ethers.getContractFactory("ICO");
    // rate = 1000 tokens per ether, duration = 10 (seconds or blocks depending on ICO contract)
    ico = await ICO.deploy(token.address, 1000, 10);
    await ico.deployed();

    // Transfer tokens to ICO contract for selling
    await token.transfer(ico.address, ethers.utils.parseEther("500000"));
  });

  it("Investor can buy tokens", async function () {
    await ico.connect(investor).buyTokens({ value: ethers.utils.parseEther("1") });
    const investorBalance = await token.balanceOf(investor.address);
    expect(investorBalance).to.equal(ethers.utils.parseEther("1000"));
  });

  it("ICO rejects purchases after deadline", async function () {
    // Increase time by 11 (seconds or blocks, match ICO logic)
    await ethers.provider.send("evm_increaseTime", [11]);
    await ethers.provider.send("evm_mine");
    await expect(
      ico.connect(investor).buyTokens({ value: ethers.utils.parseEther("1") })
    ).to.be.revertedWith("ICO has ended");
  });

  it("Owner can withdraw unsold tokens after ICO", async function () {
    await ethers.provider.send("evm_increaseTime", [11]);
    await ethers.provider.send("evm_mine");
    const before = await token.balanceOf(owner.address);
    await ico.withdrawUnsoldTokens();
    const after = await token.balanceOf(owner.address);
    expect(after).to.be.gt(before);
  });

  it("Owner can withdraw ETH raised", async function () {
    await ico.connect(investor).buyTokens({ value: ethers.utils.parseEther("2") });
    const before = await ethers.provider.getBalance(owner.address);
    const tx = await ico.withdrawETH();
    const receipt = await tx.wait();
    const gasUsed = receipt.gasUsed.mul(receipt.effectiveGasPrice);
    const after = await ethers.provider.getBalance(owner.address);
    expect(after).to.be.closeTo(
      before.add(ethers.utils.parseEther("2")).sub(gasUsed),
      ethers.utils.parseEther("0.01")
    );
  });
});
