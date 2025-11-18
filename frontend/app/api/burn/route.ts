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

    // Call Python burn script
    const args = [
      '--policy-id', policy_id,
      '--name', name
    ]

    const { stdout, stderr } = await runPythonScript('burn_nft.py', args)

    // Extract transaction hash
    const txHashMatch = stdout.match(/Transaction ID: ([a-f0-9]+)/i)
    const txHash = txHashMatch ? txHashMatch[1] : ''

    return NextResponse.json({
      success: true,
      txHash,
      message: 'NFT burned successfully',
      output: stdout
    })

  } catch (error: any) {
    console.error('Burn error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to burn NFT' },
      { status: 500 }
    )
  }
}
