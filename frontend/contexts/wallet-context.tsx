"use client"

/**
 * Wallet Connection Context
 * Manages wallet connection state and provides wallet operations
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { WalletState, ConnectedWallet, Wallet, CardanoWindow } from '@/types/wallet'

interface WalletContextType extends WalletState {
  connect: (walletName: string) => Promise<void>;
  disconnect: () => void;
  getAvailableWallets: () => { name: string; icon: string; installed: boolean }[];
  address: string | null;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined)

const SUPPORTED_WALLETS = [
  { name: 'nami', displayName: 'Nami', icon: '🦎' },
  { name: 'eternl', displayName: 'Eternl', icon: '♾️' },
  { name: 'lace', displayName: 'Lace', icon: '🎴' },
  { name: 'flint', displayName: 'Flint', icon: '🔥' },
]

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<WalletState>({
    connected: false,
    wallet: null,
    connecting: false,
    error: null,
  })

  // Check if wallet is still connected on mount
  useEffect(() => {
    // Only run on client-side
    if (typeof window === 'undefined') return
    
    const savedWallet = localStorage.getItem('connected_wallet')
    if (savedWallet) {
      const { name } = JSON.parse(savedWallet)
      connect(name).catch(() => {
        localStorage.removeItem('connected_wallet')
      })
    }
  }, [])

  const getAvailableWallets = useCallback(() => {
    // Check if running on client-side
    if (typeof window === 'undefined') {
      return SUPPORTED_WALLETS.map(wallet => ({
        name: wallet.name,
        displayName: wallet.displayName,
        icon: wallet.icon,
        installed: false,
      }))
    }
    
    const cardanoWindow = window as CardanoWindow
    return SUPPORTED_WALLETS.map(wallet => ({
      name: wallet.name,
      displayName: wallet.displayName,
      icon: wallet.icon,
      installed: !!(cardanoWindow.cardano && cardanoWindow.cardano[wallet.name]),
    }))
  }, [])

  const connect = useCallback(async (walletName: string) => {
    setState(prev => ({ ...prev, connecting: true, error: null }))

    try {
      // Check if running on client-side
      if (typeof window === 'undefined') {
        throw new Error('Wallet connection is only available on client-side')
      }
      
      const cardanoWindow = window as CardanoWindow
      
      if (!cardanoWindow.cardano) {
        throw new Error('No Cardano wallet detected. Please install a wallet extension.')
      }

      const walletObj = cardanoWindow.cardano[walletName]
      
      if (!walletObj) {
        throw new Error(`${walletName} wallet not found. Please install it first.`)
      }

      // Enable wallet
      const api = await walletObj.enable()
      
      // Get network ID (0 = testnet, 1 = mainnet)
      const networkId = await api.getNetworkId()
      
      // Check if on correct network (Preview = testnet)
      if (networkId !== 0) {
        throw new Error('Please switch your wallet to Preview Testnet')
      }

      // Get wallet address
      const usedAddresses = await api.getUsedAddresses()
      const changeAddress = await api.getChangeAddress()
      const address = usedAddresses.length > 0 ? usedAddresses[0] : changeAddress
      
      // Decode bech32 address
      const decodedAddress = address // In production, decode properly

      const connectedWallet: ConnectedWallet = {
        name: walletName,
        icon: SUPPORTED_WALLETS.find(w => w.name === walletName)?.icon || '💼',
        api,
        address: decodedAddress,
        network: networkId,
      }

      setState({
        connected: true,
        wallet: connectedWallet,
        connecting: false,
        error: null,
      })

      // Save to localStorage (client-side only)
      if (typeof window !== 'undefined') {
        localStorage.setItem('connected_wallet', JSON.stringify({ name: walletName }))
      }

      console.log('✅ Wallet connected:', walletName)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to connect wallet'
      setState({
        connected: false,
        wallet: null,
        connecting: false,
        error: errorMessage,
      })
      throw error
    }
  }, [])

  const disconnect = useCallback(() => {
    setState({
      connected: false,
      wallet: null,
      connecting: false,
      error: null,
    })
    
    // Remove from localStorage (client-side only)
    if (typeof window !== 'undefined') {
      localStorage.removeItem('connected_wallet')
    }
    
    console.log('👋 Wallet disconnected')
  }, [])

  return (
    <WalletContext.Provider
      value={{
        ...state,
        connect,
        disconnect,
        getAvailableWallets,
        address: state.wallet?.address || null,
      }}
    >
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet() {
  const context = useContext(WalletContext)
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider')
  }
  return context
}
