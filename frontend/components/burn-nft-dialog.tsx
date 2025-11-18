"use client"

/**
 * Burn NFT Dialog
 * Permanently destroys both reference and user tokens
 */

import { useState } from 'react'
import { Loader2, AlertCircle, CheckCircle2, Flame } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { WalletNFT } from '@/types/api'
import { useWallet } from '@/contexts/wallet-context'

interface BurnNFTDialogProps {
  nft: WalletNFT
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export function BurnNFTDialog({ nft, open, onOpenChange, onSuccess }: BurnNFTDialogProps) {
  const { wallet } = useWallet()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [txHash, setTxHash] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState('')

  const isConfirmed = confirmation === 'BURN'

  const handleBurn = async () => {
    if (!wallet?.address) {
      setError('Wallet not connected')
      return
    }

    if (!isConfirmed) {
      setError('Please type BURN to confirm')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      // Call backend API
      const response = await fetch(`${API_BASE_URL}/api/nft/burn`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          policy_id: nft.policy_id,
          token_name: nft.token_name,
          user_address: wallet.address,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setSuccess(true)
        setTxHash(data.tx_hash)
        setTimeout(() => {
          onSuccess()
          onOpenChange(false)
        }, 3000)
      } else {
        throw new Error(data.error || 'Burn failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to burn NFT')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setConfirmation('')
      setError(null)
      setSuccess(false)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Flame className="h-5 w-5" />
            Burn NFT
          </DialogTitle>
          <DialogDescription>
            This action is permanent and cannot be undone
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <Alert className="border-green-500">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <AlertDescription>
              <p className="font-semibold mb-2">NFT Burned Successfully!</p>
              {txHash && (
                <p className="text-xs break-all">
                  Transaction: {txHash}
                </p>
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            {/* Warning Alerts */}
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Warning:</strong> Burning will permanently destroy both the reference token
                (100) and user token (222). This action cannot be reversed!
              </AlertDescription>
            </Alert>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* NFT Info */}
            <div className="p-4 border rounded-lg bg-muted/50">
              <h4 className="font-semibold mb-2">{nft.display_name}</h4>
              <div className="text-sm space-y-1 text-muted-foreground">
                <p>Token: {nft.token_name}</p>
                <p className="text-xs break-all">Policy: {nft.policy_id}</p>
              </div>
            </div>

            {/* Confirmation Input */}
            <div>
              <Label htmlFor="confirmation">
                Type <code className="text-destructive font-bold">BURN</code> to confirm
              </Label>
              <Input
                id="confirmation"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value.toUpperCase())}
                placeholder="Type BURN"
                disabled={loading}
                className="mt-2"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleClose}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                className="flex-1 gap-2"
                onClick={handleBurn}
                disabled={loading || !isConfirmed}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <Flame className="h-4 w-4" />
                Burn NFT
              </Button>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                This operation burns both tokens from the blockchain and requires your signature.
                All metadata will be permanently lost.
              </AlertDescription>
            </Alert>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
