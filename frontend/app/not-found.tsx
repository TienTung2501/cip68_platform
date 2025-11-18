import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Construction, Home, Network, ArrowRight } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container mx-auto px-4 py-16">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center">
              <Construction className="h-8 w-8 text-orange-600 dark:text-orange-400" />
            </div>
            <CardTitle className="text-2xl">Feature Under Development</CardTitle>
          </CardHeader>
          
          <CardContent className="text-center space-y-6">
            <p className="text-muted-foreground text-lg">
              This feature is still under development and will continue to be improved in the future. 
              Currently you can look up information related to subnet, validator of subnet and miner of subnet.
            </p>
            
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Available Features:</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Badge variant="secondary" className="p-3 justify-start">
                  <Network className="h-4 w-4 mr-2" />
                  Mint Dynamic NFT
                </Badge>
                <Badge variant="secondary" className="p-3 justify-start">
                  <Network className="h-4 w-4 mr-2" />
                  Update metadata of NFT
                </Badge>
                <Badge variant="secondary" className="p-3 justify-start">
                  <Network className="h-4 w-4 mr-2" />
                  Burn NFT
                </Badge>
                <Badge variant="secondary" className="p-3 justify-start">
                  <Network className="h-4 w-4 mr-2" />
                  Query NFT
                </Badge>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
              <Button asChild size="lg">
                <Link href="/">
                  <Home className="h-4 w-4 mr-2" />
                  Back to Home
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/">
                  View Subnets
                  <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      
      <Footer />
    </div>
  )
}
