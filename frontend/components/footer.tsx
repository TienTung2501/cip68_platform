"use client"

import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Github, ExternalLink, Coins, BookOpen, FileCode } from 'lucide-react'
import { Button } from "@/components/ui/button"

const footerLinks = {
  platform: [
    { name: "Mint NFT", href: "/mint" },
    { name: "Query NFT", href: "/query" },
    { name: "Update NFT", href: "/update" },
    { name: "Burn NFT", href: "/burn" },
  ],
  resources: [
    { name: "CIP-68 Standard", href: "https://cips.cardano.org/cips/cip68/", external: true },
    { name: "PyCardano Docs", href: "https://pycardano.readthedocs.io/", external: true },
    { name: "Cardano Docs", href: "https://docs.cardano.org/", external: true },
    { name: "Aiken Language", href: "https://aiken-lang.org/", external: true },
  ],
}

export function Footer() {
  return (
    <footer className="bg-background border-t border-border">
      {/* Main Footer Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-primary flex items-center justify-center">
                <Coins className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-bold text-xl">CIP-68 NFT Platform</span>
            </div>

            <p className="text-muted-foreground text-sm leading-relaxed">
              Educational demo platform for CIP-68 NFT implementation on Cardano blockchain using PyCardano and Aiken smart contracts.
            </p>

            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="gap-1">
                <FileCode className="h-3 w-3" />
                PlutusV3
              </Badge>
              <Badge variant="outline" className="gap-1">
                <BookOpen className="h-3 w-3" />
                Educational
              </Badge>
            </div>
          </div>

          {/* Platform Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">NFT Operations</h4>
            <ul className="space-y-2">
              {footerLinks.platform.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources Links */}
          <div className="space-y-4">
            <h4 className="font-semibold text-sm">Documentation</h4>
            <ul className="space-y-2">
              {footerLinks.resources.map((link) => (
                <li key={link.name}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
                    {...(link.external && { target: "_blank", rel: "noopener noreferrer" })}
                  >
                    {link.name}
                    {link.external && <ExternalLink className="h-3 w-3" />}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Bottom Section */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            <span>© 2025 CIP-68 NFT Platform. Educational project for learning PyCardano.</span>
          </div>

          {/* GitHub Link */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="gap-2" asChild>
              <Link href="https://github.com" target="_blank" rel="noopener noreferrer">
                <Github className="h-4 w-4" />
                View on GitHub
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </footer>
  )
}
