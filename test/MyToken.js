import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();
const SUPPLY = ethers.parseEther("1000000");

describe("MyToken", () => {
  let token, admin, other;

  beforeEach(async () => {
    [admin, other] = await ethers.getSigners();
    token = await ethers.deployContract("MyToken", [SUPPLY]);
  });

  it("has a name, a symbol and 18 decimals", async () => {
    expect(await token.name()).to.equal("MyToken");
    expect(await token.symbol()).to.equal("MYT");
    expect(await token.decimals()).to.equal(18n);
  });

  it("gives the initial supply to the deployer", async () => {
    expect(await token.balanceOf(admin.address)).to.equal(SUPPLY);
  });

  it("lets only the admin mint", async () => {
    await token.mint(other.address, 1000n);
    expect(await token.balanceOf(other.address)).to.equal(1000n);
    await expect(token.connect(other).mint(other.address, 1n))
      .to.be.revertedWithCustomError(token, "OnlyAdmin");
  });
});
