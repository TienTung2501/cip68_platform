import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'

const execAsync = promisify(exec)

// Path to Python scripts
const OFF_CHAIN_DIR = path.join(process.cwd(), '..', 'off_chain')

export async function runPythonScript(
  scriptName: string,
  args: string[] = []
): Promise<{ stdout: string; stderr: string }> {
  const scriptPath = path.join(OFF_CHAIN_DIR, scriptName)
  const command = `python "${scriptPath}" ${args.join(' ')}`

  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd: OFF_CHAIN_DIR,
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    })
    return { stdout, stderr }
  } catch (error: any) {
    throw new Error(`Failed to execute ${scriptName}: ${error.message}`)
  }
}

export function parsePythonOutput(output: string): {
  success: boolean
  data?: any
  error?: string
} {
  try {
    // Try to find JSON in output
    const jsonMatch = output.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return {
        success: true,
        data: JSON.parse(jsonMatch[0])
      }
    }

    // Check for common error patterns
    if (output.toLowerCase().includes('error')) {
      return {
        success: false,
        error: output
      }
    }

    return {
      success: true,
      data: { output }
    }
  } catch (error) {
    return {
      success: false,
      error: 'Failed to parse Python output'
    }
  }
}
