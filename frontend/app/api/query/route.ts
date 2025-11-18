import { NextRequest, NextResponse } from 'next/server'
import { runPythonScript } from '@/lib/python-helper'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { policy_id, name } = body

    if (!policy_id || !name) {
      return NextResponse.json(
        { error: 'Missing required fields: policy_id, name' },
        { status: 400 }
      )
    }

    // Call Python query script
    const args = [
      '--policy-id', policy_id,
      '--name', name
    ]

    const { stdout, stderr } = await runPythonScript('query_nft.py', args)

    // Parse metadata from output
    const metadata = parseQueryOutput(stdout)

    if (!metadata) {
      return NextResponse.json(
        { error: 'NFT not found or failed to parse metadata' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      metadata: {
        ...metadata,
        policy_id,
        token_name: name
      }
    })

  } catch (error: any) {
    console.error('Query error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to query NFT' },
      { status: 500 }
    )
  }
}

function parseQueryOutput(output: string): any {
  try {
    // Extract metadata fields from Python output
    const nameMatch = output.match(/Name:\s+(.+)/i)
    const imageMatch = output.match(/Image:\s+(.+)/i)
    const descMatch = output.match(/Description:\s+(.+)/i)
    const mediaTypeMatch = output.match(/Media Type:\s+(.+)/i)

    if (!nameMatch || !imageMatch || !descMatch) {
      return null
    }

    // Extract attributes
    const attributes: any[] = []
    const attrSection = output.match(/Attributes:([\s\S]+?)(?=Files:|$)/i)
    if (attrSection) {
      const attrMatches = attrSection[1].matchAll(/- (.+?):\s+(.+)/g)
      for (const match of attrMatches) {
        attributes.push({
          trait_type: match[1].trim(),
          value: match[2].trim()
        })
      }
    }

    return {
      name: nameMatch[1].trim(),
      image: imageMatch[1].trim(),
      description: descMatch[1].trim(),
      media_type: mediaTypeMatch ? mediaTypeMatch[1].trim() : 'image/png',
      attributes,
      files: []
    }
  } catch (error) {
    console.error('Parse error:', error)
    return null
  }
}
