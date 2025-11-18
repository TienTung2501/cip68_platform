"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X, Coins } from 'lucide-react'
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "./theme-toggle"
import { Badge } from "@/components/ui/badge"
import { WalletConnectButton } from "./wallet-connect-button"

const navigation = [
  { name: "Home", href: "/" },
  { name: "My NFTs", href: "/portfolio" },
  { name: "Mint NFT", href: "/mint" },
  { name: "Query NFT", href: "/query" },
  { name: "Update NFT", href: "/update" },
  { name: "Burn NFT", href: "/burn" },
]

export function Header() {
  const pathname = usePathname()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border">
      {/* Network Badge */}
      <div className="bg-muted/30 border-b border-border px-4 py-2">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              🌐 Cardano Preview Testnet
            </Badge>
            <Badge variant="outline" className="text-xs">
              CIP-68 Standard
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="flex items-center justify-between px-4 py-3">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="h-8 w-8 rounded bg-primary flex items-center justify-center">
            <Coins className="h-4 w-4 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg">CIP-68 NFT Platform</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navigation.map((item) => (
            <Button
              key={item.name}
              variant="ghost"
              asChild
              className={pathname === item.href ? "bg-accent text-accent-foreground" : ""}
            >
              <Link href={item.href}>{item.name}</Link>
            </Button>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          <WalletConnectButton />
          <ThemeToggle />

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-border bg-background">
          <nav className="flex flex-col p-4 space-y-2">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`block py-2 px-3 text-sm rounded-md hover:bg-accent transition-colors ${
                  pathname === item.href ? "bg-accent text-accent-foreground font-medium" : ""
                }`}
                onClick={() => setIsMobileMenuOpen(false)}
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}
