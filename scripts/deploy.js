const hre = require("hardhat");

async function main() {
  const { ethers } = hre;

  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with the account:", deployer.address);

  const Token = await ethers.getContractFactory("MyToken");
  const token = await Token.deploy(ethers.parseEther("1000000")); // BURADA .utils yok
  await token.deployed();
  console.log("MyToken deployed to:", token.address);

  const ICO = await ethers.getContractFactory("ICO");
  const ico = await ICO.deploy(token.address, 1000, 10);
  await ico.deployed();
  console.log("ICO deployed to:", ico.address);

  await token.transfer(ico.address, ethers.parseEther("500000")); // BURADA DA .utils yok
  console.log("Transferred 500000 tokens to ICO contract");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
