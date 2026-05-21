import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import * as bip39 from 'bip39';
import { ethers } from 'ethers';

export interface Token {
  symbol: string;
  name: string;
  address: string;
  decimals: number;
  chainId: number;
  logoURI?: string;
  balance?: string;
}

export interface Chain {
  id: number;
  name: string;
  nativeCurrency: { symbol: string; name: string; decimals: number };
  rpcUrls: string[];
  blockExplorerUrls?: string[];
}

export interface WalletState {
  mnemonic: string | null;
  privateKey: string | null;
  publicKey: string | null;
  address: string | null;
  chainId: number;
  tokens: Token[];
  isUnlocked: boolean;
  balance: string;
  
  generateWallet: () => void;
  importFromMnemonic: (mnemonic: string) => void;
  importFromPrivateKey: (privateKey: string) => void;
  exportKeys: () => { mnemonic: string; privateKey: string };
  resetWallet: () => void;
  setChainId: (chainId: number) => void;
  updateBalance: (balance: string) => void;
  updateTokens: (tokens: Token[]) => void;
}

const SUPPORTED_CHAINS: Chain[] = [
  {
    id: 1,
    name: 'Ethereum',
    nativeCurrency: { symbol: 'ETH', name: 'Ether', decimals: 18 },
    rpcUrls: ['https://eth.llamarpc.com'],
    blockExplorerUrls: ['https://etherscan.io']
  },
  {
    id: 56,
    name: 'BNB Smart Chain',
    nativeCurrency: { symbol: 'BNB', name: 'BNB', decimals: 18 },
    rpcUrls: ['https://bsc-dataseed.binance.org'],
    blockExplorerUrls: ['https://bscscan.com']
  },
  {
    id: 137,
    name: 'Polygon',
    nativeCurrency: { symbol: 'MATIC', name: 'MATIC', decimals: 18 },
    rpcUrls: ['https://polygon-rpc.com'],
    blockExplorerUrls: ['https://polygonscan.com']
  },
  {
    id: 10,
    name: 'Optimism',
    nativeCurrency: { symbol: 'ETH', name: 'Ether', decimals: 18 },
    rpcUrls: ['https://mainnet.optimism.io'],
    blockExplorerUrls: ['https://optimistic.etherscan.io']
  },
  {
    id: 42161,
    name: 'Arbitrum',
    nativeCurrency: { symbol: 'ETH', name: 'Ether', decimals: 18 },
    rpcUrls: ['https://arb1.arbitrum.io/rpc'],
    blockExplorerUrls: ['https://arbiscan.io']
  }
];

export const TOKENS: Token[] = [
  {
    symbol: 'ETH',
    name: 'Ethereum',
    address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
    decimals: 18,
    chainId: 1
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    address: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    decimals: 6,
    chainId: 1
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    address: '0xA0b86a33E6441E6A0F1DCb04221c4590E0E8a1f5',
    decimals: 6,
    chainId: 1
  },
  {
    symbol: 'DAI',
    name: 'Dai Stablecoin',
    address: '0x6B175474E89094C44Da98b954EesddFD691dD3CA',
    decimals: 18,
    chainId: 1
  },
  {
    symbol: 'WBTC',
    name: 'Wrapped Bitcoin',
    address: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
    decimals: 8,
    chainId: 1
  },
  {
    symbol: 'BNB',
    name: 'BNB',
    address: '0xB8c77482e45F1F44dE1745F52C7D8F7B7d1aF1b6',
    decimals: 18,
    chainId: 56
  },
  {
    symbol: 'CAKE',
    name: 'PancakeSwap',
    address: '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82',
    decimals: 18,
    chainId: 56
  },
  {
    symbol: 'MATIC',
    name: 'Polygon',
    address: '0x0000000000000000000000000000000000000000',
    decimals: 18,
    chainId: 137
  },
  {
    symbol: 'WETH',
    name: 'Wrapped Ether',
    address: '0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619',
    decimals: 18,
    chainId: 137
  }
];

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      mnemonic: null,
      privateKey: null,
      publicKey: null,
      address: null,
      chainId: 1,
      tokens: TOKENS,
      isUnlocked: false,
      balance: '0.00',

      generateWallet: () => {
        const mnemonic = bip39.generateMnemonic(128);
        const seed = bip39.mnemonicToSeedSync(mnemonic);
        const hdNode = ethers.HDNodeWallet.fromSeed(seed);
        const privateKey = hdNode.privateKey;
        const publicKey = hdNode.publicKey;
        const address = hdNode.address;

        set({
          mnemonic,
          privateKey,
          publicKey,
          address,
          isUnlocked: true
        });
      },

      importFromMnemonic: (mnemonic: string) => {
        if (!bip39.validateMnemonic(mnemonic)) {
          throw new Error('Invalid mnemonic');
        }
        const seed = bip39.mnemonicToSeedSync(mnemonic);
        const hdNode = ethers.HDNodeWallet.fromSeed(seed);
        const privateKey = hdNode.privateKey;
        const publicKey = hdNode.publicKey;
        const address = hdNode.address;

        set({
          mnemonic,
          privateKey,
          publicKey,
          address,
          isUnlocked: true
        });
      },

      importFromPrivateKey: (privateKey: string) => {
        try {
          const wallet = new ethers.Wallet(privateKey);
          const publicKey = wallet.signingKey.publicKey;
          const address = wallet.address;

          set({
            mnemonic: null,
            privateKey,
            publicKey,
            address,
            isUnlocked: true
          });
        } catch {
          throw new Error('Invalid private key');
        }
      },

      exportKeys: () => {
        const { mnemonic, privateKey } = get();
        if (!mnemonic || !privateKey) {
          throw new Error('Wallet not initialized');
        }
        return { mnemonic, privateKey };
      },

      resetWallet: () => {
        set({
          mnemonic: null,
          privateKey: null,
          publicKey: null,
          address: null,
          isUnlocked: false,
          balance: '0.00'
        });
      },

      setChainId: (chainId: number) => {
        set({ chainId });
      },

      updateBalance: (balance: string) => {
        set({ balance });
      },

      updateTokens: (tokens: Token[]) => {
        set({ tokens });
      }
    }),
    {
      name: 'wallet-storage'
    }
  )
);

export { SUPPORTED_CHAINS };