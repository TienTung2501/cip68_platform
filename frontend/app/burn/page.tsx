"use client"

import { useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { 
  Flame, 
  ArrowLeft, 
  Sparkles, 
  Loader2, 
  CheckCircle2,
  AlertCircle,
  AlertTriangle
} from 'lucide-react'

export default function BurnPage() {
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState("")
  const [txHash, setTxHash] = useState("")
  const [confirmText, setConfirmText] = useState("")
  
  // Form state
  const [policyId, setPolicyId] = useState("")
  const [tokenName, setTokenName] = useState("")

  const handleBurn = async (e: React.FormEvent) => {
    e.preventDefault()

    if (confirmText !== "BURN") {
      setError('Please type "BURN" to confirm')
      return
    }

    setLoading(true)
    setError("")
    setSuccess(false)

    try {
      const response = await fetch('/api/burn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policy_id: policyId,
          name: tokenName
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to burn NFT')
      }

      setSuccess(true)
      setTxHash(data.txHash)
      
      // Reset form after success
      setTimeout(() => {
        setPolicyId("")
        setTokenName("")
        setConfirmText("")
      }, 3000)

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
                <p className="text-xs text-muted-foreground">Burn NFT</p>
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
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center shadow-lg">
                <Flame className="h-6 w-6 text-white" />
              </div>
            </div>
            <h1 className="text-4xl font-bold">Burn CIP-68 NFT</h1>
            <p className="text-muted-foreground text-lg">
              Permanently destroy both reference and user tokens
            </p>
            <Badge variant="destructive">Irreversible Action</Badge>
          </div>

          {/* Warning Card */}
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Warning: This Action Cannot Be Undone
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p>Burning will permanently destroy:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Reference Token (100) from validator script</li>
                <li>User Token (222) from your wallet</li>
                <li>All associated on-chain metadata</li>
              </ul>
              <p className="text-destructive font-medium pt-2">
                This operation is permanent and cannot be reversed!
              </p>
            </CardContent>
          </Card>

          {/* Burn Form */}
          <Card>
            <CardHeader>
              <CardTitle>NFT to Burn</CardTitle>
              <CardDescription>
                Enter the details of the NFT you want to destroy
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleBurn} className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="policyId">
                      Policy ID <span className="text-red-500">*</span>
                    </Label>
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
                    <Label htmlFor="tokenName">
                      Token Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="tokenName"
                      placeholder="DragonNFT001"
                      value={tokenName}
                      onChange={(e) => setTokenName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Confirmation */}
                <div className="pt-6 border-t space-y-4">
                  <div>
                    <Label htmlFor="confirm" className="text-base">
                      Confirm Burn
                    </Label>
                    <p className="text-sm text-muted-foreground mt-1">
                      Type <strong>BURN</strong> to confirm this action
                    </p>
                  </div>
                  <Input
                    id="confirm"
                    placeholder="Type BURN"
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    className="font-mono"
                  />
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

                {success && (
                  <div className="flex items-center gap-2 p-4 bg-primary/10 border border-primary/20 rounded-lg">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium text-primary">NFT Burned Successfully</p>
                      <p className="text-sm text-muted-foreground">
                        Both tokens have been permanently destroyed
                      </p>
                      {txHash && (
                        <p className="text-xs font-mono mt-1 break-all">
                          TX: {txHash}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="destructive"
                  className="w-full"
                  size="lg"
                  disabled={loading || !policyId || !tokenName || confirmText !== "BURN"}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Burning NFT...
                    </>
                  ) : (
                    <>
                      <Flame className="h-5 w-5 mr-2" />
                      Burn NFT Forever
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Info Card */}
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-lg">What happens when you burn?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>Reference token (100) is spent from validator script</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>User token (222) is burned from your wallet</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>All metadata is removed from the blockchain</p>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary mt-0.5" />
                <p>The NFT ceases to exist permanently</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
