"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  Edit, 
  ArrowLeft, 
  Sparkles, 
  Loader2, 
  CheckCircle2,
  AlertCircle,
  Plus,
  X
} from 'lucide-react'

interface Attribute {
  trait_type: string
  value: string
}

export default function UpdatePage() {
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [txHash, setTxHash] = useState("")
  
  // Form state
  const [policyId, setPolicyId] = useState("")
  const [tokenName, setTokenName] = useState("")
  const [newImage, setNewImage] = useState("")
  const [newDescription, setNewDescription] = useState("")
  const [newAttributes, setNewAttributes] = useState<Attribute[]>([])
  
  // Temp attribute state
  const [newTrait, setNewTrait] = useState("")
  const [newValue, setNewValue] = useState("")

  const addAttribute = () => {
    if (newTrait && newValue) {
      setNewAttributes([...newAttributes, { trait_type: newTrait, value: newValue }])
      setNewTrait("")
      setNewValue("")
    }
  }

  const removeAttribute = (index: number) => {
    setNewAttributes(newAttributes.filter((_, i) => i !== index))
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess(false)

    try {
      const newMetadata = {
        name: tokenName,
        image: newImage,
        description: newDescription,
        attributes: newAttributes
      }

      const response = await fetch('/api/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policy_id: policyId,
          name: tokenName,
          metadata: newMetadata
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update NFT')
      }

      setSuccess(true)
      setTxHash(data.txHash)

    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">CIP-68 NFT Platform</h1>
                <p className="text-xs text-muted-foreground">Update NFT</p>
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
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg">
                <Edit className="h-6 w-6 text-white" />
              </div>
            </div>
            <h1 className="text-4xl font-bold">Update CIP-68 NFT</h1>
            <p className="text-muted-foreground text-lg">
              Modify NFT metadata through the validator script
            </p>
            <Badge variant="secondary">Requires User Token (222)</Badge>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>NFT Identification</CardTitle>
              <CardDescription>
                Specify which NFT you want to update
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdate} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="policyId">Policy ID <span className="text-red-500">*</span></Label>
                    <Input
                      id="policyId"
                      placeholder="1f32f479abc..."
                      value={policyId}
                      onChange={(e) => setPolicyId(e.target.value)}
                      required
                      className="font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tokenName">Token Name <span className="text-red-500">*</span></Label>
                    <Input
                      id="tokenName"
                      placeholder="DragonNFT001"
                      value={tokenName}
                      onChange={(e) => setTokenName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="pt-4 border-t space-y-4">
                  <div>
                    <Label className="text-base">New Metadata</Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Update the fields you want to change
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="newImage">New Image URL</Label>
                    <Input
                      id="newImage"
                      placeholder="ipfs://... or https://..."
                      value={newImage}
                      onChange={(e) => setNewImage(e.target.value)}
                      maxLength={64}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="newDescription">New Description</Label>
                    <Textarea
                      id="newDescription"
                      placeholder="Updated description..."
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      maxLength={64}
                      rows={3}
                    />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <Label className="text-base">New Attributes</Label>
                  
                  {newAttributes.length > 0 && (
                    <div className="space-y-2">
                      {newAttributes.map((attr, index) => (
                        <div key={index} className="flex items-center gap-2 p-3 bg-muted rounded-lg">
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
                          <Button type="button" variant="ghost" size="icon" onClick={() => removeAttribute(index)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Trait type"
                      value={newTrait}
                      onChange={(e) => setNewTrait(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Input
                        placeholder="Value"
                        value={newValue}
                        onChange={(e) => setNewValue(e.target.value)}
                      />
                      <Button type="button" variant="outline" size="icon" onClick={addAttribute}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                    <div>
                      <p className="font-medium text-destructive">Error</p>
                      <p className="text-sm text-destructive/80">{error}</p>
                    </div>
                  </div>
                )}

                {success && (
                  <div className="flex items-center gap-2 p-4 bg-primary/10 border border-primary/20 rounded-lg">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                    <div>
                      <p className="font-medium text-primary">Updated!</p>
                      <p className="text-sm">NFT metadata updated successfully</p>
                      {txHash && <p className="text-xs font-mono mt-1">TX: {txHash}</p>}
                    </div>
                  </div>
                )}

                <Button type="submit" className="w-full" size="lg" disabled={loading}>
                  {loading ? (
                    <><Loader2 className="h-5 w-5 mr-2 animate-spin" />Updating...</>
                  ) : (
                    <><Edit className="h-5 w-5 mr-2" />Update NFT</>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
