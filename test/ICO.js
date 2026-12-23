import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();
const eth = ethers.parseEther;
const FOR_SALE = eth("5000");

describe("ICO", () => {
  let token, ico, owner, buyer;

  beforeEach(async () => {
    [owner, buyer] = await ethers.getSigners();
    token = await ethers.deployContract("MyToken", [eth("1000000")]);
    ico = await ethers.deployContract("ICO", [token.target, 1000n, 10n]); // 1000 per ETH, 10 minutes
    await token.transfer(ico.target, FOR_SALE);
  });

  const endSale = () => networkHelpers.time.increase(10 * 60);

  it("sells tokens at the fixed rate", async () => {
    await expect(ico.connect(buyer).buyTokens({ value: eth("1.5") }))
      .to.emit(ico, "TokensPurchased")
      .withArgs(buyer.address, eth("1.5"), eth("1500"));
    expect(await token.balanceOf(buyer.address)).to.equal(eth("1500"));
    expect(await ethers.provider.getBalance(ico.target)).to.equal(eth("1.5"));
  });

  it("treats a plain ETH transfer as a purchase", async () => {
    await buyer.sendTransaction({ to: ico.target, value: eth("1") });
    expect(await token.balanceOf(buyer.address)).to.equal(eth("1000"));
  });

  it("can sell exactly everything, but not more", async () => {
    await expect(ico.connect(buyer).buyTokens({ value: eth("5") + 1n }))
      .to.be.revertedWithCustomError(ico, "NotEnoughTokens")
      .withArgs(FOR_SALE + 1000n, FOR_SALE);
    await ico.connect(buyer).buyTokens({ value: eth("5") });
    expect(await token.balanceOf(ico.target)).to.equal(0n);
  });

  it("refuses a purchase without ETH", async () => {
    await expect(ico.connect(buyer).buyTokens())
      .to.be.revertedWithCustomError(ico, "NoEthSent");
  });

  it("refuses purchases from the deadline on", async () => {
    await networkHelpers.time.setNextBlockTimestamp(await ico.endTime());
    await expect(ico.connect(buyer).buyTokens({ value: 1n }))
      .to.be.revertedWithCustomError(ico, "SaleEnded");
  });

  it("pays the raised ETH to the owner", async () => {
    await ico.connect(buyer).buyTokens({ value: eth("2") });
    await expect(ico.withdrawETH())
      .to.changeEtherBalances(ethers, [owner, ico], [eth("2"), -eth("2")]);
  });

  it("returns unsold tokens only after the sale", async () => {
    await expect(ico.withdrawUnsoldTokens())
      .to.be.revertedWithCustomError(ico, "SaleStillOpen");
    await endSale();
    await ico.withdrawUnsoldTokens();
    expect(await token.balanceOf(owner.address)).to.equal(eth("1000000"));
  });

  it("keeps everyone else away from the funds", async () => {
    await endSale();
    await expect(ico.connect(buyer).withdrawETH())
      .to.be.revertedWithCustomError(ico, "OnlyOwner");
    await expect(ico.connect(buyer).withdrawUnsoldTokens())
      .to.be.revertedWithCustomError(ico, "OnlyOwner");
  });
});
