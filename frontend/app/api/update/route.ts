import { NextRequest, NextResponse } from 'next/server'
import { runPythonScript } from '@/lib/python-helper'
import fs from 'fs'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { policy_id, name, metadata } = body

    if (!policy_id || !name || !metadata) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Create temporary JSON file for new metadata
    const tempDir = path.join(process.cwd(), 'temp')
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true })
    }

    const tempFile = path.join(tempDir, `update-${Date.now()}.json`)
    fs.writeFileSync(tempFile, JSON.stringify(metadata, null, 2))

    try {
      // Call Python update script
      const args = [
        '--policy-id', policy_id,
        '--name', name,
        '--metadata-file', tempFile
      ]

      const { stdout, stderr } = await runPythonScript('update_nft.py', args)

      // Clean up temp file
      fs.unlinkSync(tempFile)

      // Extract transaction hash
      const txHashMatch = stdout.match(/Transaction ID: ([a-f0-9]+)/i)
      const txHash = txHashMatch ? txHashMatch[1] : ''

      return NextResponse.json({
        success: true,
        txHash,
        message: 'NFT updated successfully',
        output: stdout
      })

    } catch (error: any) {
      if (fs.existsSync(tempFile)) {
        fs.unlinkSync(tempFile)
      }
      throw error
    }

  } catch (error: any) {
    console.error('Update error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update NFT' },
      { status: 500 }
    )
  }
}
