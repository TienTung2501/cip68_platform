"use client"

/**
 * Update NFT Dialog
 * Allows updating NFT metadata through wallet signing
 */

import { useState } from 'react'
import { Loader2, AlertCircle, CheckCircle2 } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { WalletNFT } from '@/types/api'
import { useWallet } from '@/contexts/wallet-context'

interface UpdateNFTDialogProps {
  nft: WalletNFT
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export function UpdateNFTDialog({ nft, open, onOpenChange, onSuccess }: UpdateNFTDialogProps) {
  const { wallet } = useWallet()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [txHash, setTxHash] = useState<string | null>(null)

  // Form state
  const [name, setName] = useState(nft.metadata?.name || nft.display_name)
  const [image, setImage] = useState(nft.metadata?.image || '')
  const [description, setDescription] = useState(nft.metadata?.description || '')
  const [attributes, setAttributes] = useState(
    JSON.stringify(nft.metadata?.attributes || {}, null, 2)
  )

  const handleUpdate = async () => {
    if (!wallet?.address) {
      setError('Wallet not connected')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      // Parse attributes
      let parsedAttributes = {}
      if (attributes.trim()) {
        try {
          parsedAttributes = JSON.parse(attributes)
        } catch (e) {
          throw new Error('Invalid JSON in attributes')
        }
      }

      // Prepare new metadata
      const newMetadata = {
        name,
        image,
        description,
        ...parsedAttributes,
      }

      // Call backend API
      const response = await fetch(`${API_BASE_URL}/api/nft/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          policy_id: nft.policy_id,
          token_name: nft.token_name,
          new_metadata: newMetadata,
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
        throw new Error(data.error || 'Update failed')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update NFT')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (!loading) {
      setError(null)
      setSuccess(false)
      onOpenChange(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Update NFT Metadata</DialogTitle>
          <DialogDescription>
            Modify the metadata of your CIP-68 NFT. This requires a transaction signature.
          </DialogDescription>
        </DialogHeader>

        {success ? (
          <Alert className="border-green-500">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <AlertDescription>
              <p className="font-semibold mb-2">NFT Updated Successfully!</p>
              {txHash && (
                <p className="text-xs break-all">
                  Transaction: {txHash}
                </p>
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Form Fields */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="NFT Name"
                  disabled={loading}
                />
              </div>

              <div>
                <Label htmlFor="image">Image URL *</Label>
                <Input
                  id="image"
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  placeholder="https://... or ipfs://..."
                  disabled={loading}
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your NFT..."
                  rows={3}
                  disabled={loading}
                />
              </div>

              <div>
                <Label htmlFor="attributes">Attributes (JSON)</Label>
                <Textarea
                  id="attributes"
                  value={attributes}
                  onChange={(e) => setAttributes(e.target.value)}
                  placeholder='{"trait": "value", "rarity": "rare"}'
                  rows={5}
                  className="font-mono text-sm"
                  disabled={loading}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Optional: Add custom attributes as JSON key-value pairs
                </p>
              </div>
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
                className="flex-1 gap-2"
                onClick={handleUpdate}
                disabled={loading || !name || !image}
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Update NFT
              </Button>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>Note:</strong> Updating metadata requires spending the reference token from
                the validator and sending it back with new datum. You must own the user token (222).
              </AlertDescription>
            </Alert>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
