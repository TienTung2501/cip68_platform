import { NextRequest, NextResponse } from 'next/server'
import { runPythonScript } from '@/lib/python-helper'
import fs from 'fs'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, image, description, attributes, media_type, files } = body

    if (!name || !image || !description) {
      return NextResponse.json(
        { error: 'Missing required fields: name, image, description' },
        { status: 400 }
      )
    }

    // Create temporary JSON file for metadata
    const tempDir = path.join(process.cwd(), 'temp')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }

    const metadata = {
      name,
      image,
      description,
      attributes: attributes || [],
      media_type: media_type || 'image/png',
      files: files || []
    }

    const tempFile = path.join(tempDir, `mint-${Date.now()}.json`)
    fs.writeFileSync(tempFile, JSON.stringify(metadata, null, 2))

    try {
      // Call Python mint script
      const args = [
        '--name', name,
        '--metadata-file', tempFile
      ]

      const { stdout, stderr } = await runPythonScript('mint_nft.py', args)

      // Clean up temp file
      fs.unlinkSync(tempFile)

      // Extract transaction hash from output
      const txHashMatch = stdout.match(/Transaction ID: ([a-f0-9]+)/i)
      const txHash = txHashMatch ? txHashMatch[1] : ''

      // Extract policy ID
      const policyMatch = stdout.match(/Policy ID: ([a-f0-9]+)/i)
      const policyId = policyMatch ? policyMatch[1] : ''

      return NextResponse.json({
        success: true,
        txHash,
        policyId,
        message: 'NFT minted successfully',
        output: stdout
      })

    } catch (error: any) {
      // Clean up temp file on error
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile)
      }
      throw error
    }

  } catch (error: any) {
    console.error('Mint error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to mint NFT' },
      { status: 500 }
    )
  }
}
