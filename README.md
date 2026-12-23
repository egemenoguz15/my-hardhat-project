# Token sale

An ERC-20 token, a contract that sells it for ETH until a deadline, and a small React page to buy it. A learning project: the contracts have not been audited, so keep them on a local or test network.

![Sale page after a purchase of 1,500 MYT](docs/desktop.jpg)

<details>
<summary>On a phone, dark theme</summary>

<img src="docs/phone.jpg" width="300" alt="The same page on a narrow screen with the dark theme">

</details>

## Contracts

**`MyToken`** is a standard OpenZeppelin ERC-20. The deployer receives the initial supply and can mint more.

**`ICO`** sells the tokens it holds:

| Function | Who | What |
|---|---|---|
| `buyTokens()`, or plain ETH | anyone, before the deadline | Sends `rate` tokens per ETH |
| `withdrawETH()` | owner, any time | Collects the raised ETH |
| `withdrawUnsoldTokens()` | owner, after the deadline | Takes back what was not sold |

Buyers trust the owner: there is no refund, no minimum goal, and the token admin can mint without limit.

## Run it

Needs Node.js 22.13 or newer.

```bash
git clone https://github.com/egemenoguz15/my-hardhat-project.git
cd my-hardhat-project
npm install
npm install --prefix frontend
```

Then use three terminals:

```bash
npm run node            # 1. local blockchain with funded test accounts
npm run deploy:local    # 2. deploy both contracts and connect the page to them
npm run web             # 3. open http://localhost:5173
```

To buy, import one of the private keys printed by `npm run node` into MetaMask. The page offers to add the local network by itself. **Those keys are public, so never send real funds to them.**

The sale runs for 7 days. For a shorter one, set `SALE_MINUTES` before deploying.

## Tests

```bash
npm test                    # contracts
npm test --prefix frontend  # amounts, countdown and error messages
```

## Built with

Solidity 0.8.28, OpenZeppelin 5, Hardhat 3, ethers 6, React 19, Vite 8.

## Türkçe özet

ETH karşılığında, belirli bir süre boyunca sabit fiyattan satılan bir ERC-20 token'ı ve satın alma sayfası. Öğrenme amaçlıdır, denetimden geçmemiştir; yalnızca yerel ağda veya test ağında kullanın.
