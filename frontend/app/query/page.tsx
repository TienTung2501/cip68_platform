"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  Search, 
  ArrowLeft, 
  Sparkles, 
  Loader2, 
  AlertCircle,
  Image as ImageIcon,
  FileText,
  Tag,
  ExternalLink
} from 'lucide-react'

interface NFTMetadata {
  name: string
  image: string
  description: string
  attributes: Array<{ trait_type: string; value: string }>
  media_type: string
  files: string[]
  policy_id?: string
  token_name?: string
}

export default function QueryPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [metadata, setMetadata] = useState<NFTMetadata | null>(null)
  
  // Form state
  const [policyId, setPolicyId] = useState("")
  const [tokenName, setTokenName] = useState("")

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setMetadata(null)

    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ policy_id: policyId, name: tokenName })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to query NFT')
      }

      setMetadata(data.metadata)

    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">CIP-68 NFT Platform</h1>
                <p className="text-xs text-muted-foreground">Query NFT</p>
              </div>
            </Link>
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Page Header */}
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg">
                <Search className="h-6 w-6 text-white" />
              </div>
            </div>
            <h1 className="text-4xl font-bold">Query CIP-68 NFT</h1>
            <p className="text-muted-foreground text-lg">
              Retrieve and decode NFT metadata from the blockchain
            </p>
          </div>

          {/* Query Form */}
          <Card>
            <CardHeader>
              <CardTitle>Search NFT</CardTitle>
              <CardDescription>
                Enter the Policy ID and Token Name to query NFT metadata
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleQuery} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="policyId">
                    Policy ID <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="policyId"
                    placeholder="e.g., 1f32f479abc123..."
                    value={policyId}
                    onChange={(e) => setPolicyId(e.target.value)}
                    required
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    The minting policy ID (hex format)
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tokenName">
                    Token Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="tokenName"
                    placeholder="e.g., DragonNFT001"
                    value={tokenName}
                    onChange={(e) => setTokenName(e.target.value)}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    The base name of the NFT (without label prefix)
                  </p>
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                    <div className="flex-1">
                      <p className="font-medium text-destructive">Error</p>
                      <p className="text-sm text-destructive/80">{error}</p>
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={loading || !policyId || !tokenName}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Querying...
                    </>
                  ) : (
                    <>
                      <Search className="h-5 w-5 mr-2" />
                      Query NFT
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Results */}
          {metadata && (
            <Card className="border-primary/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    NFT Metadata
                  </CardTitle>
                  <Badge variant="default">Found</Badge>
                </div>
                <CardDescription>
                  Decoded from on-chain reference token datum
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Basic Info */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <Label className="text-muted-foreground">Name</Label>
                      <p className="text-lg font-semibold mt-1">{metadata.name}</p>
                    </div>

                    <div>
                      <Label className="text-muted-foreground">Description</Label>
                      <p className="mt-1">{metadata.description}</p>
                    </div>

                    <div>
                      <Label className="text-muted-foreground">Media Type</Label>
                      <Badge variant="secondary" className="mt-1">
                        {metadata.media_type}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {metadata.image && (
                      <div>
                        <Label className="text-muted-foreground flex items-center gap-2">
                          <ImageIcon className="h-4 w-4" />
                          Image URL
                        </Label>
                        <div className="mt-2 p-3 bg-muted rounded-lg break-all">
                          <a
                            href={metadata.image}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline flex items-center gap-1"
                          >
                            {metadata.image}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    )}

                    {metadata.policy_id && (
                      <div>
                        <Label className="text-muted-foreground">Policy ID</Label>
                        <p className="text-xs font-mono mt-1 break-all">
                          {metadata.policy_id}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Attributes */}
                {metadata.attributes && metadata.attributes.length > 0 && (
                  <div className="pt-4 border-t">
                    <Label className="flex items-center gap-2 mb-3">
                      <Tag className="h-4 w-4" />
                      Attributes ({metadata.attributes.length})
                    </Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {metadata.attributes.map((attr, index) => (
                        <div
                          key={index}
                          className="p-3 bg-primary/5 border border-primary/10 rounded-lg"
                        >
                          <p className="text-xs text-muted-foreground">
                            {attr.trait_type}
                          </p>
                          <p className="font-medium mt-1">{attr.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Files */}
                {metadata.files && metadata.files.length > 0 && (
                  <div className="pt-4 border-t">
                    <Label className="mb-2 block">Files</Label>
                    <div className="space-y-2">
                      {metadata.files.map((file, index) => (
                        <div
                          key={index}
                          className="p-2 bg-muted rounded text-sm font-mono break-all"
                        >
                          {file}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* View on Explorer */}
                {metadata.policy_id && (
                  <div className="pt-4 border-t">
                    <Button variant="outline" className="w-full" asChild>
                      <a
                        href={`https://preview.cardanoscan.io/token/${metadata.policy_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="h-4 w-4 mr-2" />
                        View on Cardano Explorer
                      </a>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  )
}
