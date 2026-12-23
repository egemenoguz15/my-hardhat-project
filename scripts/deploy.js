// Deploys the token and the sale, funds the sale and points the web page at it.
import { writeFile } from "node:fs/promises";
import { network } from "hardhat";

const SUPPLY = "1000000";
const FOR_SALE = "500000";
const TOKENS_PER_ETH = 1000n;
const MINUTES = BigInt(process.env.SALE_MINUTES ?? 7 * 24 * 60);

const { ethers } = await network.create();
const [deployer] = await ethers.getSigners();
const { chainId } = await ethers.provider.getNetwork();
console.log(`Deploying from ${deployer.address} on chain ${chainId}`);

const token = await ethers.deployContract("MyToken", [ethers.parseEther(SUPPLY)]);
await token.waitForDeployment();
const ico = await ethers.deployContract("ICO", [token.target, TOKENS_PER_ETH, MINUTES]);
await ico.waitForDeployment();
await (await token.transfer(ico.target, ethers.parseEther(FOR_SALE))).wait();

console.log(`MyToken: ${token.target}`);
console.log(`ICO:     ${ico.target} (holds ${FOR_SALE} MYT)`);

const target = new URL("../frontend/.env.local", import.meta.url);
await writeFile(target, `VITE_ICO_ADDRESS=${ico.target}\nVITE_CHAIN_ID=${chainId}\n`);
console.log("Wrote frontend/.env.local");
