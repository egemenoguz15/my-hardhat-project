const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MyToken", function () {
  let Token, token, owner, addr1;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    Token = await ethers.getContractFactory("MyToken");
    token = await Token.deploy(ethers.utils.parseEther("1000000"));
    await token.deployed();
  });

  it("Token is deployed with correct name and symbol", async function () {
    expect(await token.name()).to.equal("MyToken");
    expect(await token.symbol()).to.equal("MYT");
  });

  it("Initial supply is assigned to owner", async function () {
    const ownerBalance = await token.balanceOf(owner.address);
    expect(ownerBalance).to.equal(ethers.utils.parseEther("1000000"));
  });

  it("Only admin can mint tokens", async function () {
    const amount = ethers.utils.parseEther("1000");
    await token.mint(addr1.address, amount);
    expect(await token.balanceOf(addr1.address)).to.equal(amount);

    await expect(
      token.connect(addr1).mint(addr1.address, amount)
    ).to.be.revertedWith("Only admin can mint");
  });
});
