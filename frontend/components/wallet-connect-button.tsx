"use client"

/**
 * Wallet Connection Button Component
 * Displays wallet connection status and handles connect/disconnect
 */

import { useState } from 'react'
import { Wallet, LogOut, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { useWallet } from '@/contexts/wallet-context'

export function WalletConnectButton() {
  const { connected, wallet, connecting, error, connect, disconnect, getAvailableWallets } = useWallet()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)

  const handleConnect = async (walletName: string) => {
    setConnectError(null)
    try {
      await connect(walletName)
      setDialogOpen(false)
    } catch (error) {
      setConnectError(error instanceof Error ? error.message : 'Failed to connect')
    }
  }

  const handleDisconnect = () => {
    disconnect()
    setDialogOpen(false)
  }

  const availableWallets = getAvailableWallets()

  if (connected && wallet) {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="gap-2">
          <span>{wallet.icon}</span>
          <span className="hidden sm:inline">
            {wallet.address.slice(0, 8)}...{wallet.address.slice(-6)}
          </span>
        </Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDisconnect}
          className="gap-2"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Disconnect</span>
        </Button>
      </div>
    )
  }

  return (
    <>
      <Button
        onClick={() => setDialogOpen(true)}
        disabled={connecting}
        className="gap-2"
      >
        <Wallet className="h-4 w-4" />
        {connecting ? 'Connecting...' : 'Connect Wallet'}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect Wallet</DialogTitle>
            <DialogDescription>
              Choose a wallet to connect to the CIP-68 NFT Platform
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {connectError && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{connectError}</AlertDescription>
              </Alert>
            )}

            <div className="grid gap-2">
              {availableWallets.map((wallet) => (
                <Button
                  key={wallet.name}
                  variant="outline"
                  className="justify-start gap-3 h-auto py-3"
                  onClick={() => handleConnect(wallet.name)}
                  disabled={!wallet.installed || connecting}
                >
                  <span className="text-2xl">{wallet.icon}</span>
                  <div className="flex flex-col items-start">
                    <span className="font-semibold">{wallet.name}</span>
                    {!wallet.installed && (
                      <span className="text-xs text-muted-foreground">Not installed</span>
                    )}
                  </div>
                </Button>
              ))}
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Make sure your wallet is set to <strong>Preview Testnet</strong>
              </AlertDescription>
            </Alert>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
