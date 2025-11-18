"use client"

import { useState } from "react"
import Link from "next/link"
import { useWallet } from "@/contexts/wallet-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  Coins, 
  ArrowLeft, 
  Sparkles, 
  Plus, 
  X, 
  Loader2, 
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon,
  FileText
} from 'lucide-react'

interface Attribute {
  trait_type: string
  value: string
}

export default function MintPage() {
  const { wallet, address } = useWallet()
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [txHash, setTxHash] = useState("")
  
  // Form state
  const [name, setName] = useState("")
  const [image, setImage] = useState("")
  const [description, setDescription] = useState("")
  const [attributes, setAttributes] = useState<Attribute[]>([])
  const [mediaType, setMediaType] = useState("image/png")
  
  // Temp attribute state
  const [newTrait, setNewTrait] = useState("")
  const [newValue, setNewValue] = useState("")

  const addAttribute = () => {
    if (newTrait && newValue) {
      setAttributes([...attributes, { trait_type: newTrait, value: newValue }])
      setNewTrait("")
      setNewValue("")
    }
  }

  const removeAttribute = (index: number) => {
    setAttributes(attributes.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Check wallet connection
    if (!wallet || !address) {
      setError("Please connect your wallet first")
      return
    }

    setLoading(true)
    setError("")
    setSuccess(false)

    try {
      // Convert attributes array to object format
      const attributesObj = attributes.reduce((acc, attr) => {
        acc[attr.trait_type] = attr.value
        return acc
      }, {} as Record<string, string>)

      // Call backend to mint NFT (backend signs and submits)
      // User doesn't need to sign mint tx because they don't spend anything
      const response = await fetch('http://localhost:8000/api/nft/mint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          image,
          description,
          attributes: attributesObj,
          user_address: address,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Failed to mint NFT')
      }

      const result = await response.json()
      setSuccess(true)
      setTxHash(result.tx_hash)
      
      // Reset form
      setTimeout(() => {
        setName("")
        setImage("")
        setDescription("")
        setAttributes([])
        setMediaType("image/png")
      }, 3000)

    } catch (err: any) {
      setError(err.message || "Failed to mint NFT")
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
                <p className="text-xs text-muted-foreground">Mint New NFT</p>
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
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                <Coins className="h-6 w-6 text-white" />
              </div>
            </div>
            <h1 className="text-4xl font-bold">Mint CIP-68 NFT</h1>
            <p className="text-muted-foreground text-lg">
              Create a new dynamic NFT with rich on-chain metadata
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Badge variant="secondary">Reference Token (100)</Badge>
              <Badge variant="secondary">User Token (222)</Badge>
            </div>
          </div>

          {/* Form Card */}
          <Card>
            <CardHeader>
              <CardTitle>NFT Metadata</CardTitle>
              <CardDescription>
                Fill in the details for your new CIP-68 NFT. All metadata will be stored on-chain.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">
                      NFT Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="name"
                      placeholder="e.g., DragonNFT001"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      maxLength={32}
                    />
                    <p className="text-xs text-muted-foreground">
                      Max 32 characters. This will be the token name.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="image">
                      Image URL <span className="text-red-500">*</span>
                    </Label>
                    <div className="relative">
                      <ImageIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="image"
                        placeholder="ipfs://... or https://..."
                        value={image}
                        onChange={(e) => setImage(e.target.value)}
                        required
                        className="pl-10"
                        maxLength={64}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      IPFS or HTTPS URL. Max 64 bytes.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">
                      Description <span className="text-red-500">*</span>
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Describe your NFT..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                      maxLength={64}
                      rows={3}
                    />
                    <p className="text-xs text-muted-foreground">
                      Max 64 bytes due to Plutus datum size limit.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="mediaType">Media Type</Label>
                    <Input
                      id="mediaType"
                      placeholder="e.g., image/png"
                      value={mediaType}
                      onChange={(e) => setMediaType(e.target.value)}
                      maxLength={64}
                    />
                  </div>
                </div>

                {/* Attributes */}
                <div className="space-y-4 pt-6 border-t">
                  <div>
                    <Label className="text-base">Attributes (Optional)</Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Add custom traits to your NFT
                    </p>
                  </div>

                  {/* Existing Attributes */}
                  {attributes.length > 0 && (
                    <div className="space-y-2">
                      {attributes.map((attr, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 p-3 bg-muted rounded-lg"
                        >
                          <div className="flex-1 grid grid-cols-2 gap-2">
                            <div>
                              <p className="text-xs text-muted-foreground">Trait</p>
                              <p className="font-medium">{attr.trait_type}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Value</p>
                              <p className="font-medium">{attr.value}</p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeAttribute(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Attribute */}
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Trait type (e.g., Rarity)"
                      value={newTrait}
                      onChange={(e) => setNewTrait(e.target.value)}
                      maxLength={32}
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Value (e.g., Legendary)"
                        value={newValue}
                        onChange={(e) => setNewValue(e.target.value)}
                        maxLength={32}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={addAttribute}
                        disabled={!newTrait || !newValue}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Status Messages */}
                {error && (
                  <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                    <div className="flex-1">
                      <p className="font-medium text-destructive">Error</p>
                      <p className="text-sm text-destructive/80 w-full break-words break-all">{error}</p>
                    </div>
                  </div>
                )}

                {success && (
                  <div className="flex items-center gap-2 p-4 bg-primary/10 border border-primary/20 rounded-lg">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium text-primary">Success!</p>
                      <p className="text-sm text-muted-foreground">
                        NFT minted successfully
                      </p>
                      {txHash && (
                        <p className="text-xs font-mono mt-1 break-all">
                          TX: {txHash}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={loading || !name || !image || !description}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Minting NFT...
                    </>
                  ) : (
                    <>
                      <Coins className="h-5 w-5 mr-2" />
                      Mint NFT
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Info Card */}
          <Card className="bg-primary/5">
            <CardHeader>
              <CardTitle className="text-lg">What happens when you mint?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>Two tokens will be created: Reference Token (100) and User Token (222)</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>Reference token sent to validator script with metadata datum</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>User token sent to your wallet as proof of ownership</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>Metadata can be updated later using the Update page</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
