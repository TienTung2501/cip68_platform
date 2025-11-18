"use client"

import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Coins, 
  Search, 
  Edit, 
  Flame, 
  FileText, 
  Sparkles, 
  CheckCircle2,
  ArrowRight,
  Code2,
  Wallet
} from 'lucide-react'

const features = [
  {
    title: "Mint NFT",
    description: "Create new CIP-68 token pairs with rich metadata including name, image, description, and custom attributes.",
    icon: <Coins className="h-6 w-6" />,
    href: "/mint",
    color: "from-green-500 to-emerald-600",
    badge: "Create",
    features: ["Reference Token (100)", "User Token (222)", "On-chain Metadata"]
  },
  {
    title: "Query NFT",
    description: "Retrieve and decode full CIP-68 metadata from the blockchain including all attributes and files.",
    icon: <Search className="h-6 w-6" />,
    href: "/query",
    color: "from-blue-500 to-cyan-600",
    badge: "Read",
    features: ["Decode Metadata", "View Attributes", "Check Ownership"]
  },
  {
    title: "Update NFT",
    description: "Modify NFT metadata by spending the reference token from the validator script with ownership proof.",
    icon: <Edit className="h-6 w-6" />,
    href: "/update",
    color: "from-purple-500 to-pink-600",
    badge: "Modify",
    features: ["Update Attributes", "Change Metadata", "Validator Script"]
  },
  {
    title: "Burn NFT",
    description: "Permanently destroy both reference and user tokens using native script and validator interaction.",
    icon: <Flame className="h-6 w-6" />,
    href: "/burn",
    color: "from-red-500 to-orange-600",
    badge: "Destroy",
    features: ["Burn User Token", "Burn Reference Token", "Cleanup"]
  },
]

const stats = [
  { label: "Network", value: "Preview Testnet", icon: <CheckCircle2 className="h-4 w-4" /> },
  { label: "Protocol", value: "PlutusV3", icon: <Code2 className="h-4 w-4" /> },
  { label: "Standard", value: "CIP-68", icon: <FileText className="h-4 w-4" /> },
  { label: "Framework", value: "PyCardano", icon: <Wallet className="h-4 w-4" /> },
]

export default function HomePage() {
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
                <p className="text-xs text-muted-foreground">Dynamic NFT on Cardano</p>
              </div>
            </Link>
            <Link href="/docs">
              <Button variant="outline" size="sm" className="gap-2">
                <FileText className="h-4 w-4" />
                Documentation
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 space-y-12">
        {/* Hero Section */}
        <div className="text-center space-y-6 py-12 relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-primary/5 rounded-3xl" />
          <div className="relative">
            <div className="flex items-center justify-center gap-3 mb-6">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg">
                <Sparkles className="h-8 w-8 text-white" />
              </div>
            </div>
            <h1 className="text-5xl md:text-7xl font-bold mb-4">
              CIP-68 Dynamic NFT
              <br />
              <span className="text-primary">Demo Platform</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
              Learn and experience CIP-68 standard on Cardano blockchain. Mint, query, update, and burn NFTs with rich on-chain metadata using PyCardano and Aiken smart contracts.
            </p>
            
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
              {stats.map((stat, index) => (
                <div key={index} className="bg-card border rounded-lg p-3">
                  <div className="flex items-center justify-center gap-2 text-primary mb-1">
                    {stat.icon}
                    <span className="text-xs font-medium">{stat.label}</span>
                  </div>
                  <p className="text-sm font-bold text-center">{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div>
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">NFT Operations</h2>
            <p className="text-muted-foreground">
              Complete CIP-68 lifecycle management on Cardano blockchain
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="relative overflow-hidden hover:shadow-lg transition-shadow">
                <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-5`} />
                <CardHeader className="relative">
                  <div className="flex items-start justify-between">
                    <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-white shadow-lg`}>
                      {feature.icon}
                    </div>
                    <Badge variant="secondary">{feature.badge}</Badge>
                  </div>
                  <CardTitle className="text-2xl mt-4">{feature.title}</CardTitle>
                  <CardDescription className="text-base">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="relative">
                  <div className="space-y-2 mb-4">
                    {feature.features.map((item, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        {item}
                      </div>
                    ))}
                  </div>
                  <Link href={feature.href}>
                    <Button className="w-full gap-2 group">
                      Go to {feature.title}
                      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* About Section */}
        <Card className="bg-card/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-2xl">About This Platform</CardTitle>
            <CardDescription className="text-base">
              Educational demo for CIP-68 implementation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-primary" />
                  Technology Stack
                </h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• <strong>Smart Contracts:</strong> Aiken (PlutusV3)</li>
                  <li>• <strong>Off-chain:</strong> PyCardano (Python)</li>
                  <li>• <strong>Frontend:</strong> Next.js + TypeScript</li>
                  <li>• <strong>Network:</strong> Cardano Preview Testnet</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  CIP-68 Features
                </h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Reference Token (100) with on-chain metadata</li>
                  <li>• User Token (222) for ownership</li>
                  <li>• Dynamic metadata updates via validator</li>
                  <li>• Rich metadata: name, image, description, attributes</li>
                </ul>
              </div>
            </div>
            
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground">
                This is an educational project demonstrating CIP-68 standard implementation on Cardano. 
                All operations are performed on the Preview testnet. Learn how to build dynamic NFTs with updatable metadata.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* CTA Section */}
        <div className="text-center space-y-6 py-12 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 rounded-3xl">
          <h2 className="text-3xl font-bold">Ready to Get Started?</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Choose an operation above to interact with CIP-68 NFTs on Cardano blockchain
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/mint">
              <Button size="lg" className="gap-2">
                <Coins className="h-5 w-5" />
                Mint Your First NFT
              </Button>
            </Link>
            <Link href="/query">
              <Button variant="outline" size="lg" className="gap-2">
                <Search className="h-5 w-5" />
                Query Existing NFT
              </Button>
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t mt-12">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-center md:text-left">
              <p className="text-sm text-muted-foreground">
                © 2025 CIP-68 NFT Platform. Educational Demo Project.
              </p>
              <p className="text-xs text-muted-foreground">
                Built with PyCardano, Aiken, and Next.js
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link href="https://github.com" target="_blank">
                <Button variant="ghost" size="sm">GitHub</Button>
              </Link>
              <Link href="/docs">
                <Button variant="ghost" size="sm">Documentation</Button>
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
