// Everything that talks to the chain, kept apart from the interface.
import { BrowserProvider, Contract, JsonRpcProvider, parseEther, toQuantity } from "ethers";

export const ICO_ADDRESS = import.meta.env.VITE_ICO_ADDRESS;
export const CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID ?? 31337);
const RPC_URL = import.meta.env.VITE_RPC_URL ?? "http://127.0.0.1:8545";

const ICO_ABI = [
  "function token() view returns (address)",
  "function rate() view returns (uint256)",
  "function endTime() view returns (uint256)",
  "function buyTokens() payable",
  "error SaleEnded()",
  "error NoEthSent()",
  "error NotEnoughTokens(uint256 wanted, uint256 available)",
];
const TOKEN_ABI = [
  "function symbol() view returns (string)",
  "function balanceOf(address) view returns (uint256)",
];

let reader;
const readProvider = () =>
  (reader ??= new JsonRpcProvider(RPC_URL, CHAIN_ID, { staticNetwork: true }));

export async function loadSale() {
  const provider = readProvider();
  const ico = new Contract(ICO_ADDRESS, ICO_ABI, provider);
  const token = new Contract(await ico.token(), TOKEN_ABI, provider);
  const [rate, endTime, symbol, available, block] = await Promise.all([
    ico.rate(), ico.endTime(), token.symbol(), token.balanceOf(ICO_ADDRESS),
    provider.getBlock("latest"),
  ]);
  return {
    rate, symbol, available, tokenAddress: token.target,
    endsAt: Number(endTime) * 1000,
    // Purchases are judged by chain time, which can run ahead of this computer's clock.
    clockOffset: Math.max(0, block.timestamp * 1000 - Date.now()),
  };
}

export async function loadBalances(account, tokenAddress) {
  const provider = readProvider();
  const token = new Contract(tokenAddress, TOKEN_ABI, provider);
  const [eth, tokens] = await Promise.all([
    provider.getBalance(account), token.balanceOf(account),
  ]);
  return { eth, tokens };
}

export async function connectWallet() {
  const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });
  return account;
}

async function useSaleNetwork() {
  const chainId = toQuantity(CHAIN_ID);
  if (Number(await window.ethereum.request({ method: "eth_chainId" })) === CHAIN_ID) return;
  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain", params: [{ chainId }],
    });
  } catch (error) {
    if (error.code !== 4902 || CHAIN_ID !== 31337) throw error; // 4902: unknown to the wallet
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [{
        chainId, chainName: "Hardhat (local)", rpcUrls: [RPC_URL],
        nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
      }],
    });
  }
}

export async function buy(value, onSent) {
  await useSaleNetwork();
  const signer = await new BrowserProvider(window.ethereum).getSigner();
  const transaction = await new Contract(ICO_ADDRESS, ICO_ABI, signer).buyTokens({ value });
  onSent(transaction.hash);
  await transaction.wait();
}

/** Turn what the user typed into wei, or null when it is not a positive amount. */
export function parseAmount(text) {
  try {
    const value = parseEther(text.trim().replace(",", "."));
    return value > 0n ? value : null;
  } catch {
    return null;
  }
}

export function explainError(error) {
  const code = error?.code ?? error?.info?.error?.code;
  if (code === "ACTION_REJECTED" || code === 4001) return "You cancelled the request in your wallet.";
  if (code === "INSUFFICIENT_FUNDS") return "There is not enough ETH in your wallet for this and the fee.";
  switch (error?.revert?.name) {
    case "SaleEnded": return "The sale has ended.";
    case "NotEnoughTokens": return "The sale does not have that many tokens left.";
    default: return "The purchase did not go through. Check your wallet and try again.";
  }
}

export function formatCountdown(milliseconds) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const [days, hours, minutes] = [seconds / 86400, (seconds / 3600) % 24, (seconds / 60) % 60]
    .map(Math.floor);
  if (days) return `${days} d ${hours} h`;
  if (hours) return `${hours} h ${minutes} min`;
  return minutes ? `${minutes} min ${seconds % 60} s` : `${seconds} s`;
}
