"use client"

/**
 * Portfolio Page - My NFTs
 * Displays all CIP-68 NFTs owned by connected wallet
 */

import { useState, useEffect } from 'react'
import { Wallet, RefreshCw, Search, Eye, Edit, Trash2, AlertCircle } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useWallet } from '@/contexts/wallet-context'
import { WalletNFT } from '@/types/api'
import { NFTDetailsDialog } from "@/components/nft-details-dialog"
import { UpdateNFTDialog } from "@/components/update-nft-dialog"
import { BurnNFTDialog } from "@/components/burn-nft-dialog"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export default function PortfolioPage() {
  const { connected, wallet } = useWallet()
  const [nfts, setNfts] = useState<WalletNFT[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  
  // Dialog states
  const [selectedNFT, setSelectedNFT] = useState<WalletNFT | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [updateOpen, setUpdateOpen] = useState(false)
  const [burnOpen, setBurnOpen] = useState(false)

  const fetchNFTs = async () => {
    if (!wallet?.address) return

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_BASE_URL}/api/wallet/${wallet.address}/nfts`)
      const data = await response.json()

      if (data.success) {
        setNfts(data.nfts)
      } else {
        setError(data.error || 'Failed to load NFTs')
      }
    } catch (err) {
      setError('Failed to connect to backend server')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (connected && wallet) {
      fetchNFTs()
    }
  }, [connected, wallet])

  const filteredNFTs = nfts.filter(nft =>
    nft.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    nft.token_name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleViewDetails = (nft: WalletNFT) => {
    setSelectedNFT(nft)
    setDetailsOpen(true)
  }

  const handleUpdate = (nft: WalletNFT) => {
    setSelectedNFT(nft)
    setUpdateOpen(true)
  }

  const handleBurn = (nft: WalletNFT) => {
    setSelectedNFT(nft)
    setBurnOpen(true)
  }

  const handleActionComplete = () => {
    // Refresh NFT list after action
    fetchNFTs()
  }

  if (!connected) {
    return (
      <div className="container mx-auto px-4 py-16">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              Wallet Not Connected
            </CardTitle>
            <CardDescription>
              Please connect your wallet to view your NFTs
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Use the "Connect Wallet" button in the header to get started
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">My NFTs</h1>
        <p className="text-muted-foreground">
          CIP-68 NFTs in your wallet: {wallet?.address.slice(0, 12)}...{wallet?.address.slice(-8)}
        </p>
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search NFTs by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={fetchNFTs} disabled={loading} className="gap-2">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Error State */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="overflow-hidden">
              <div className="h-48 bg-muted animate-pulse" />
              <CardContent className="p-4 space-y-3">
                <div className="h-4 bg-muted rounded animate-pulse" />
                <div className="h-3 bg-muted rounded w-2/3 animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredNFTs.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Wallet className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">No NFTs Found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery
                ? 'No NFTs match your search criteria'
                : 'You don\'t have any CIP-68 NFTs yet'}
            </p>
            {!searchQuery && (
              <Button asChild>
                <a href="/mint">Mint Your First NFT</a>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* NFT Grid */}
      {!loading && filteredNFTs.length > 0 && (
        <>
          <div className="mb-4 text-sm text-muted-foreground">
            Showing {filteredNFTs.length} of {nfts.length} NFT{nfts.length !== 1 ? 's' : ''}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredNFTs.map((nft) => (
              <Card key={`${nft.policy_id}.${nft.token_name}`} className="overflow-hidden hover:shadow-lg transition-shadow">
                {/* NFT Image */}
                <div className="relative h-48 bg-muted">
                  {nft.metadata?.image ? (
                    <img
                      src={nft.metadata.image}
                      alt={nft.display_name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.src = '/placeholder-nft.png'
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Wallet className="h-16 w-16 text-muted-foreground" />
                    </div>
                  )}
                  <Badge className="absolute top-2 right-2">
                    CIP-68
                  </Badge>
                </div>

                {/* NFT Info */}
                <CardContent className="p-4">
                  <h3 className="font-semibold text-lg mb-1 truncate">
                    {nft.display_name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3 truncate">
                    {nft.token_name}
                  </p>

                  {nft.metadata?.description && (
                    <p className="text-sm mb-4 line-clamp-2">
                      {nft.metadata.description}
                    </p>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => handleViewDetails(nft)}
                    >
                      <Eye className="h-4 w-4" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 gap-2"
                      onClick={() => handleUpdate(nft)}
                    >
                      <Edit className="h-4 w-4" />
                      Update
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="gap-2"
                      onClick={() => handleBurn(nft)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {/* Dialogs */}
      {selectedNFT && (
        <>
          <NFTDetailsDialog
            nft={selectedNFT}
            open={detailsOpen}
            onOpenChange={setDetailsOpen}
          />
          <UpdateNFTDialog
            nft={selectedNFT}
            open={updateOpen}
            onOpenChange={setUpdateOpen}
            onSuccess={handleActionComplete}
          />
          <BurnNFTDialog
            nft={selectedNFT}
            open={burnOpen}
            onOpenChange={setBurnOpen}
            onSuccess={handleActionComplete}
          />
        </>
      )}
    </div>
  )
}
