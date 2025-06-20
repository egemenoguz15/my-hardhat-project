import React, { useEffect, useState } from "react";
import { ethers } from "ethers";
import tokenAbi from "./abis/MyToken.json";
import icoAbi from "./abis/ICO.json";

const tokenAddress = "YOUR_DEPLOYED_TOKEN_ADDRESS";
const icoAddress = "YOUR_DEPLOYED_ICO_ADDRESS";

function App() {
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [account, setAccount] = useState(null);
  const [tokenContract, setTokenContract] = useState(null);
  const [icoContract, setIcoContract] = useState(null);
  const [tokenBalance, setTokenBalance] = useState("0");
  const [buyAmount, setBuyAmount] = useState("");

  // MetaMask bağlanma fonksiyonu
  const connectWallet = async () => {
    if (window.ethereum) {
      const prov = new ethers.BrowserProvider(window.ethereum);
      setProvider(prov);
      await window.ethereum.request({ method: "eth_requestAccounts" });
      const signer = await prov.getSigner();
      setSigner(signer);
      const addr = await signer.getAddress();
      setAccount(addr);

      const token = new ethers.Contract(tokenAddress, tokenAbi.abi, signer);
      setTokenContract(token);
      const ico = new ethers.Contract(icoAddress, icoAbi.abi, signer);
      setIcoContract(ico);
    } else {
      alert("Please install MetaMask!");
    }
  };

  // Token bakiyesini al
  const fetchTokenBalance = async () => {
    if (tokenContract && account) {
      const balance = await tokenContract.balanceOf(account);
      setTokenBalance(ethers.formatEther(balance));
    }
  };

  useEffect(() => {
    if (tokenContract && account) {
      fetchTokenBalance();
    }
  }, [tokenContract, account]);

  // Token satın alma fonksiyonu
  const buyTokens = async () => {
    if (!icoContract) return;

    try {
      const tx = await icoContract.buyTokens({
        value: ethers.parseEther(buyAmount),
      });
      await tx.wait();
      alert("Token satın alındı!");
      fetchTokenBalance();
    } catch (err) {
      alert("Hata: " + err.message);
    }
  };

  return (
    <div style={{ padding: 20 }}>
      <h1>ICO Frontend</h1>
      {!account ? (
        <button onClick={connectWallet}>Cüzdanı Bağla</button>
      ) : (
        <>
          <p>Cüzdan: {account}</p>
          <p>Token Bakiyesi: {tokenBalance}</p>
          <input
            type="text"
            placeholder="Satın alınacak ETH miktarı"
            value={buyAmount}
            onChange={(e) => setBuyAmount(e.target.value)}
          />
          <button onClick={buyTokens}>Token Satın Al</button>
        </>
      )}
    </div>
  );
}

export default App;
