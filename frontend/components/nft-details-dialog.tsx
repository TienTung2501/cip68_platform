"use client"

/**
 * NFT Details Dialog
 * Displays full NFT information and metadata
 */

import { ExternalLink, Copy, CheckCircle2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { WalletNFT } from '@/types/api'
import { useState } from 'react'

interface NFTDetailsDialogProps {
  nft: WalletNFT
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NFTDetailsDialog({ nft, open, onOpenChange }: NFTDetailsDialogProps) {
  const [copied, setCopied] = useState<string | null>(null)

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    setCopied(label)
    setTimeout(() => setCopied(null), 2000)
  }

  const explorerUrl = `https://preview.cardanoscan.io/token/${nft.user_token}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            NFT Details
            <Badge>CIP-68</Badge>
          </DialogTitle>
          <DialogDescription>
            Complete information about your NFT
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* NFT Image */}
          {nft.metadata?.image && (
            <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
              <img
                src={nft.metadata.image}
                alt={nft.display_name}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Basic Info */}
          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Name</label>
              <p className="text-lg font-semibold">{nft.display_name}</p>
            </div>

            {nft.metadata?.description && (
              <div>
                <label className="text-sm font-medium text-muted-foreground">Description</label>
                <p className="text-sm">{nft.metadata.description}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Attributes */}
          {nft.metadata?.attributes && Object.keys(nft.metadata.attributes).length > 0 && (
            <>
              <div>
                <h4 className="font-semibold mb-3">Attributes</h4>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(nft.metadata.attributes).map(([key, value]) => (
                    <div key={key} className="p-3 rounded-lg bg-muted">
                      <div className="text-xs text-muted-foreground uppercase">{key}</div>
                      <div className="font-medium">{String(value)}</div>
                    </div>
                  ))}
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Technical Details */}
          <div className="space-y-3">
            <h4 className="font-semibold">Technical Details</h4>
            
            <div className="space-y-2 text-sm">
              <div>
                <label className="text-muted-foreground">Policy ID</label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="flex-1 p-2 bg-muted rounded text-xs break-all">
                    {nft.policy_id}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(nft.policy_id, 'policy')}
                  >
                    {copied === 'policy' ? (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div>
                <label className="text-muted-foreground">Token Name</label>
                <div className="flex items-center gap-2 mt-1">
                  <code className="flex-1 p-2 bg-muted rounded text-xs break-all">
                    {nft.token_name}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(nft.token_name, 'name')}
                  >
                    {copied === 'name' ? (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              <div>
                <label className="text-muted-foreground">User Token (222)</label>
                <code className="block p-2 bg-muted rounded text-xs break-all mt-1">
                  {nft.user_token}
                </code>
              </div>

              <div>
                <label className="text-muted-foreground">Reference Token (100)</label>
                <code className="block p-2 bg-muted rounded text-xs break-all mt-1">
                  {nft.reference_token}
                </code>
              </div>
            </div>
          </div>

          <Separator />

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 gap-2"
              onClick={() => window.open(explorerUrl, '_blank')}
            >
              <ExternalLink className="h-4 w-4" />
              View on Explorer
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
