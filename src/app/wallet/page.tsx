"use client";

import { useState, useEffect } from "react";
import { ethers } from "ethers";
import { useWalletStore, TOKENS, SUPPORTED_CHAINS, type Token } from "@/lib/wallet-store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function MultiChainWallet() {
  const {
    mnemonic,
    privateKey,
    publicKey,
    address,
    chainId,
    tokens,
    isUnlocked,
    balance,
    generateWallet,
    importFromMnemonic,
    importFromPrivateKey,
    exportKeys,
    resetWallet,
    setChainId,
    updateBalance,
    updateTokens
  } = useWalletStore();

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [showSwapDialog, setShowSwapDialog] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  
  const [importType, setImportType] = useState<"mnemonic" | "privateKey">("mnemonic");
  const [importValue, setImportValue] = useState("");
  
  const [sendAddress, setSendAddress] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [sendToken, setSendToken] = useState<Token | null>(null);
  
  const [swapFrom, setSwapFrom] = useState<Token | null>(null);
  const [swapTo, setSwapTo] = useState<Token | null>(null);
  const [swapAmount, setSwapAmount] = useState("");
  
  const [bankDetails, setBankDetails] = useState({
    accountNumber: "",
    accountName: "",
    bankName: "",
    amount: ""
  });

  useEffect(() => {
    if (isUnlocked && address) {
      const provider = new ethers.JsonRpcProvider(SUPPORTED_CHAINS.find(c => c.id === chainId)?.rpcUrls[0]);
      provider.getBalance(address).then(b => {
        updateBalance(parseFloat(ethers.formatEther(b)).toFixed(4));
      });
    }
  }, [isUnlocked, address, chainId, updateBalance]);

  const handleGenerateWallet = () => {
    generateWallet();
    setShowCreateDialog(true);
  };

  const handleImport = () => {
    try {
      if (importType === "mnemonic") {
        importFromMnemonic(importValue);
      } else {
        importFromPrivateKey(importValue);
      }
      setShowImportDialog(false);
    } catch (e) {
      alert((e as Error).message);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  const handleSend = () => {
    if (!sendAddress || !sendAmount) {
      alert("Please fill all fields");
      return;
    }
    alert(`Transaction sent: ${sendAmount} ${sendToken?.symbol || "ETH"} to ${sendAddress}`);
    setShowSendDialog(false);
  };

  const handleSwap = () => {
    if (!swapFrom || !swapTo || !swapAmount) {
      alert("Please fill all fields");
      return;
    }
    alert(`Swapped ${swapAmount} ${swapFrom.symbol} to ${swapTo.symbol}`);
    setShowSwapDialog(false);
  };

  const handleWithdraw = () => {
    if (!bankDetails.accountNumber || !bankDetails.amount) {
      alert("Please fill all fields");
      return;
    }
    alert(`Withdrawal initiated: ₦${bankDetails.amount} to ${bankDetails.bankName}`);
    setShowWithdrawDialog(false);
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 flex items-center justify-center p-4">
        <div className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-2xl p-8 max-w-md w-full">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-1-1V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-1 1v6a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Multi-Chain Wallet</h1>
            <p className="text-gray-400">Secure cross-chain crypto wallet</p>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleGenerateWallet}
              className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold rounded-xl hover:from-cyan-400 hover:to-blue-500 transition-all"
            >
              Create New Wallet
            </button>
            <button
              onClick={() => setShowImportDialog(true)}
              className="w-full py-4 bg-gray-700 text-white font-bold rounded-xl hover:bg-gray-600 transition-all"
            >
              Import Wallet
            </button>
          </div>
        </div>

        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="bg-gray-800 border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-white">Your Recovery Phrase</DialogTitle>
              <DialogDescription className="text-gray-400">
                Write down these 12 words and keep them safe. Never share them with anyone.
              </DialogDescription>
            </DialogHeader>
            <div className="bg-gray-900/50 border border-gray-600 rounded-xl p-4">
              <div className="grid grid-cols-3 gap-2">
                {mnemonic?.split(" ").map((word, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-cyan-400">{i + 1}.</span>
                    <span className="text-white font-mono">{word}</span>
                  </div>
                ))}
              </div>
            </div>
            <button
              onClick={() => setShowCreateDialog(false)}
              className="w-full py-3 bg-cyan-500 text-white font-bold rounded-xl"
            >
              I&apos;ve Saved My Phrase
            </button>
          </DialogContent>
        </Dialog>

        <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
          <DialogContent className="bg-gray-800 border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-white">Import Wallet</DialogTitle>
            </DialogHeader>
            <Tabs defaultValue="mnemonic" onValueChange={(v) => setImportType(v as any)}>
              <TabsList className="bg-gray-900">
                <TabsTrigger value="mnemonic">Mnemonic</TabsTrigger>
                <TabsTrigger value="privateKey">Private Key</TabsTrigger>
              </TabsList>
              <TabsContent value="mnemonic">
                <textarea
                  placeholder="Enter your 12-word recovery phrase"
                  className="w-full h-24 bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono resize-none"
                  value={importValue}
                  onChange={(e) => setImportValue(e.target.value)}
                />
              </TabsContent>
              <TabsContent value="privateKey">
                <textarea
                  placeholder="Enter your private key"
                  className="w-full h-24 bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono resize-none"
                  value={importValue}
                  onChange={(e) => setImportValue(e.target.value)}
                />
              </TabsContent>
            </Tabs>
            <button
              onClick={handleImport}
              className="w-full py-3 bg-cyan-500 text-white font-bold rounded-xl"
            >
              Import Wallet
            </button>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 text-white">
      <header className="border-b border-gray-800 bg-gray-900/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-1-1V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-1 1v6a2 2 0 002 2z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold">Multi-Chain Wallet</h1>
          </div>
          <select
            value={chainId}
            onChange={(e) => setChainId(Number(e.target.value))}
            className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white"
          >
            {SUPPORTED_CHAINS.map((chain) => (
              <option key={chain.id} value={chain.id}>{chain.name}</option>
            ))}
          </select>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-2xl p-6 mb-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-gray-400 text-sm">Total Balance</p>
                  <p className="text-3xl font-bold">{balance} {SUPPORTED_CHAINS.find(c => c.id === chainId)?.nativeCurrency.symbol || 'ETH'}</p>
                </div>
                <button
                  onClick={() => setShowExportDialog(true)}
                  className="px-4 py-2 bg-gray-700 rounded-lg text-sm"
                >
                  Export Keys
                </button>
              </div>
              <div className="bg-gray-900/50 rounded-xl p-4">
                <p className="text-gray-400 text-xs mb-2">Wallet Address</p>
                <div className="flex items-center gap-2">
                  <p className="font-mono text-sm">{address?.slice(0, 6)}...{address?.slice(-4)}</p>
                  <button
                    onClick={() => handleCopy(address || "")}
                    className="text-cyan-400 hover:text-cyan-300"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-gray-800/50 backdrop-blur border border-gray-700 rounded-2xl p-6">
              <h2 className="text-lg font-bold mb-4">Tokens</h2>
              <div className="space-y-3">
                {tokens.filter(t => t.chainId === chainId || t.chainId === 1).map((token) => (
                  <div key={token.symbol} className="flex justify-between items-center py-3 border-b border-gray-700">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full flex items-center justify-center">
                        <span className="font-bold text-xs">{token.symbol.slice(0, 2)}</span>
                      </div>
                      <div>
                        <p className="font-semibold">{token.name}</p>
                        <p className="text-gray-400 text-sm">{token.symbol}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono">{token.balance || "0.00"}</p>
                      <p className="text-gray-400 text-sm">$0.00</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setShowSendDialog(true)}
                className="p-6 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-2xl text-white font-bold hover:from-cyan-400 hover:to-blue-500 transition-all"
              >
                <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9-7-9-7-9 7 9 7z" />
                </svg>
                Send
              </button>
              <button
                onClick={() => setShowSwapDialog(true)}
                className="p-6 bg-gradient-to-r from-purple-500 to-pink-600 rounded-2xl text-white font-bold hover:from-purple-400 hover:to-pink-500 transition-all"
              >
                <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Swap
              </button>
            </div>
            <button
              onClick={() => setShowWithdrawDialog(true)}
              className="w-full p-6 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-2xl text-white font-bold hover:from-emerald-400 hover:to-teal-500 transition-all"
            >
              <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              Withdraw to Bank (NGN)
            </button>
            <button
              onClick={resetWallet}
              className="w-full p-4 bg-gray-800 border border-gray-600 rounded-xl text-red-400 font-bold hover:bg-gray-700 transition-all"
            >
              Reset Wallet
            </button>
          </div>
        </div>
      </main>

      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Export Wallet Keys</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-gray-900/50 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-2">Mnemonic Phrase</p>
              <p className="font-mono text-sm break-all">{mnemonic || "N/A"}</p>
            </div>
            <div className="bg-gray-900/50 rounded-xl p-4">
              <p className="text-gray-400 text-xs mb-2">Private Key</p>
              <p className="font-mono text-sm break-all">{privateKey || "N/A"}</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showSendDialog} onOpenChange={setShowSendDialog}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Send Tokens</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-gray-400 text-xs">Token</label>
              <select
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white mt-1"
                onChange={(e) => setSendToken(tokens.find(t => t.symbol === e.target.value) || TOKENS[0])}
              >
                {tokens.filter(t => t.chainId === chainId || t.chainId === 1).map(t => (
                  <option key={t.symbol} value={t.symbol}>{t.symbol}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-xs">Recipient Address</label>
              <input
                type="text"
                placeholder="0x..."
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono mt-1"
                value={sendAddress}
                onChange={(e) => setSendAddress(e.target.value)}
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs">Amount</label>
              <input
                type="number"
                placeholder="0.0"
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono mt-1"
                value={sendAmount}
                onChange={(e) => setSendAmount(e.target.value)}
              />
            </div>
            <button
              onClick={handleSend}
              className="w-full py-3 bg-cyan-500 text-white font-bold rounded-xl"
            >
              Send
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showSwapDialog} onOpenChange={setShowSwapDialog}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Swap Tokens</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-gray-400 text-xs">From</label>
              <select
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white mt-1"
                onChange={(e) => setSwapFrom(tokens.find(t => t.symbol === e.target.value) || null)}
              >
                <option value="">Select token</option>
                {tokens.filter(t => t.chainId === chainId || t.chainId === 1).map(t => (
                  <option key={t.symbol} value={t.symbol}>{t.symbol}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-xs">To</label>
              <select
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white mt-1"
                onChange={(e) => setSwapTo(tokens.find(t => t.symbol === e.target.value) || null)}
              >
                <option value="">Select token</option>
                {tokens.filter(t => t.chainId === chainId || t.chainId === 1).map(t => (
                  <option key={t.symbol} value={t.symbol}>{t.symbol}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-xs">Amount</label>
              <input
                type="number"
                placeholder="0.0"
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono mt-1"
                value={swapAmount}
                onChange={(e) => setSwapAmount(e.target.value)}
              />
            </div>
            <button
              onClick={handleSwap}
              className="w-full py-3 bg-purple-500 text-white font-bold rounded-xl"
            >
              Swap
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showWithdrawDialog} onOpenChange={setShowWithdrawDialog}>
        <DialogContent className="bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white">Withdraw to Bank (NGN)</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-gray-400 text-xs">Bank Name</label>
              <select
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white mt-1"
                value={bankDetails.bankName}
                onChange={(e) => setBankDetails({...bankDetails, bankName: e.target.value})}
              >
                <option value="">Select Bank</option>
                <option value="GTBank">GTBank</option>
                <option value="Access Bank">Access Bank</option>
                <option value="First Bank">First Bank</option>
                <option value="Zenith Bank">Zenith Bank</option>
                <option value="UBA">UBA</option>
                <option value="Stanbic IBTC">Stanbic IBTC</option>
              </select>
            </div>
            <div>
              <label className="text-gray-400 text-xs">Account Number</label>
              <input
                type="text"
                placeholder="0XXXXXXXXX"
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono mt-1"
                value={bankDetails.accountNumber}
                onChange={(e) => setBankDetails({...bankDetails, accountNumber: e.target.value})}
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs">Account Name</label>
              <input
                type="text"
                placeholder="John Doe"
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white mt-1"
                value={bankDetails.accountName}
                onChange={(e) => setBankDetails({...bankDetails, accountName: e.target.value})}
              />
            </div>
            <div>
              <label className="text-gray-400 text-xs">Amount (NGN)</label>
              <input
                type="number"
                placeholder="0.00"
                className="w-full bg-gray-900 border border-gray-600 rounded-xl p-3 text-white font-mono mt-1"
                value={bankDetails.amount}
                onChange={(e) => setBankDetails({...bankDetails, amount: e.target.value})}
              />
            </div>
            <button
              onClick={handleWithdraw}
              className="w-full py-3 bg-emerald-500 text-white font-bold rounded-xl"
            >
              Withdraw to Bank
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}