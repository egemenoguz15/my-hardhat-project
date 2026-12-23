import { formatEther } from "ethers";
import { useCallback, useEffect, useState } from "react";
import {
  ICO_ADDRESS, buy, connectWallet, explainError, formatCountdown, loadBalances, loadSale,
  parseAmount,
} from "./sale.js";

const number = (wei, digits = 2) =>
  Number(formatEther(wei)).toLocaleString("en", { maximumFractionDigits: digits });
const short = (address) => `${address.slice(0, 6)}…${address.slice(-4)}`;

export default function App() {
  const [sale, setSale] = useState(null);
  const [problem, setProblem] = useState("");
  const [account, setAccount] = useState("");
  const [balances, setBalances] = useState(null);
  const [now, setNow] = useState(Date.now);

  const refresh = useCallback(async () => {
    if (!ICO_ADDRESS) return setProblem("no-address");
    try {
      const loaded = await loadSale();
      setSale(loaded);
      setBalances(account ? await loadBalances(account, loaded.tokenAddress) : null);
      setProblem("");
    } catch {
      setProblem("no-chain");
    }
  }, [account]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const wallet = window.ethereum;
    if (!wallet?.on) return;
    const update = ([first]) => setAccount(first ?? "");
    wallet.on("accountsChanged", update);
    return () => wallet.removeListener("accountsChanged", update);
  }, []);

  if (problem) return <Setup problem={problem} onRetry={refresh} />;
  if (!sale) return <main className="center"><p role="status">Loading the sale…</p></main>;

  const remaining = sale.endsAt - now - sale.clockOffset;
  const status = remaining <= 0 ? "ended" : sale.available === 0n ? "sold-out" : "open";

  return (
    <main>
      <header>
        <img src="/icon.svg" alt="" width="40" height="40" />
        <h1>{sale.symbol} token sale</h1>
      </header>

      <dl className="facts">
        <div><dt>Price</dt><dd>1 ETH = {Number(sale.rate).toLocaleString("en")} {sale.symbol}</dd></div>
        <div><dt>Still for sale</dt><dd>{number(sale.available, 0)} {sale.symbol}</dd></div>
        <div>
          <dt>{status === "ended" ? "Sale" : "Ends in"}</dt>
          <dd>{status === "ended" ? "Ended" : formatCountdown(remaining)}</dd>
        </div>
      </dl>

      <Purchase {...{ sale, status, account, balances, setAccount }} onBought={refresh} />

      <footer>
        Sale contract <code>{ICO_ADDRESS}</code>
      </footer>
    </main>
  );
}

function Purchase({ sale, status, account, balances, setAccount, onBought }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);

  const value = parseAmount(text);
  const received = value ? value * sale.rate : 0n;
  const issue =
    text && !value ? "Enter an amount of ETH, such as 0.5."
      : received > sale.available ? `Only ${number(sale.available)} ${sale.symbol} are left.`
        : balances && value > balances.eth ? "That is more ETH than you have."
          : "";

  async function connect() {
    setMessage(null);
    try {
      setAccount(await connectWallet());
    } catch (error) {
      setMessage({ kind: "error", text: explainError(error) });
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (!value || issue) return;
    setMessage(null);
    setBusy("Confirm in your wallet…");
    try {
      await buy(value, () => setBusy("Waiting for the network…"));
      setMessage({ kind: "success", text: `You bought ${number(received, 6)} ${sale.symbol}.` });
      setText("");
      await onBought();
    } catch (error) {
      setMessage({ kind: "error", text: explainError(error) });
    } finally {
      setBusy("");
    }
  }

  let action;
  if (status === "ended") action = <p className="notice">This sale has ended. Tokens can no longer be bought.</p>;
  else if (status === "sold-out") action = <p className="notice">All tokens have been sold.</p>;
  else if (!window.ethereum) action = (
    <p className="notice">
      To buy, open this page in a browser with an Ethereum wallet such as{" "}
      <a href="https://metamask.io/download/">MetaMask</a>.
    </p>
  );
  else if (!account) action = <button type="button" onClick={connect}>Connect wallet</button>;
  else action = (
    <form onSubmit={submit}>
      <label htmlFor="amount">You pay</label>
      <div className="amount">
        <input id="amount" inputMode="decimal" autoComplete="off" placeholder="0.0" value={text}
          onChange={(event) => setText(event.target.value)} disabled={Boolean(busy)}
          aria-invalid={Boolean(issue)} aria-describedby="issue" />
        <span>ETH</span>
      </div>
      <p id="issue" className="issue">{issue}</p>
      <p className="receive">
        <span>You receive</span>
        <output htmlFor="amount">{number(received, 6)} {sale.symbol}</output>
      </p>
      <button disabled={!value || Boolean(issue) || Boolean(busy)}>
        {busy || `Buy ${sale.symbol}`}
      </button>
    </form>
  );

  return (
    <section className="card" aria-label="Buy tokens">
      {account && balances && (
        <p className="wallet">
          <code title={account}>{short(account)}</code>
          <span>{number(balances.eth, 4)} ETH</span>
          <span>{number(balances.tokens)} {sale.symbol}</span>
        </p>
      )}
      {action}
      <p role="status" className={`message ${message?.kind ?? ""}`}>{message?.text}</p>
    </section>
  );
}

function Setup({ problem, onRetry }) {
  return (
    <main className="center">
      <h1>{problem === "no-address" ? "No sale is set up yet" : "Cannot reach the sale"}</h1>
      <p>
        {problem === "no-address"
          ? "Deploy the contracts first, then restart this page:"
          : "Check that the network is running and the contracts are deployed:"}
      </p>
      <pre>{"npm run node\nnpm run deploy:local"}</pre>
      <button type="button" onClick={onRetry}>Try again</button>
    </main>
  );
}
