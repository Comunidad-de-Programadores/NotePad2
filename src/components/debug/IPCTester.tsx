import { useState } from 'react'
import { Button } from '@/components/ui/Button'

export function IPCTester() {
    const [testResult, setTestResult] = useState<string>('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string>('')

    const testEcho = async () => {
        setIsLoading(true)
        setError('')
        setTestResult('')

        console.log('[IPCTester] Starting echo test...')

        try {
            const api = window.electronAPI
            if (!api) {
                throw new Error('electronAPI not available')
            }

            console.log('[IPCTester] Calling test.echo...')
            const result = await api.test.echo('Hello from renderer!')
            console.log('[IPCTester] Result received:', result)

            setTestResult(result)
        } catch (err) {
            console.error('[IPCTester] Error:', err)
            setError(err instanceof Error ? err.message : String(err))
        } finally {
            setIsLoading(false)
        }
    }

    const testPing = async () => {
        setIsLoading(true)
        setError('')
        setTestResult('')

        console.log('[IPCTester] Starting ping test...')

        try {
            const api = window.electronAPI
            if (!api) {
                throw new Error('electronAPI not available')
            }

            console.log('[IPCTester] Calling fileSystem.ping...')
            const result = await api.fileSystem.ping()
            console.log('[IPCTester] Ping result received:', result)

            setTestResult(`Ping: ${result}`)
        } catch (err) {
            console.error('[IPCTester] Ping error:', err)
            setError(err instanceof Error ? err.message : String(err))
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div style={{
            background: '#2a2a2a',
            padding: '20px',
            borderRadius: '8px',
            marginTop: '20px',
            borderLeft: '4px solid #3b82f6'
        }}>
            <h2 style={{ color: '#3b82f6', marginTop: 0 }}>🧪 IPC Test</h2>

            <div style={{ marginBottom: '15px', display: 'flex', gap: '10px' }}>
                <Button
                    onClick={testEcho}
                    disabled={isLoading}
                >
                    {isLoading ? 'Testing...' : 'Test Echo'}
                </Button>

                <Button
                    onClick={testPing}
                    disabled={isLoading}
                    variant="outline"
                >
                    {isLoading ? 'Testing...' : 'Test fs-ping'}
                </Button>
            </div>

            {testResult && (
                <div style={{
                    background: '#1a4d2e',
                    padding: '10px',
                    borderRadius: '4px',
                    color: '#4ade80',
                    marginTop: '10px'
                }}>
                    <strong>✅ Success:</strong> {testResult}
                </div>
            )}

            {error && (
                <div style={{
                    background: '#4d1a1a',
                    padding: '10px',
                    borderRadius: '4px',
                    color: '#ef4444',
                    marginTop: '10px'
                }}>
                    <strong>❌ Error:</strong> {error}
                </div>
            )}

            <div style={{
                marginTop: '15px',
                fontSize: '12px',
                color: '#888',
                fontFamily: 'monospace'
            }}>
                Check browser console and terminal for detailed logs
            </div>
        </div>
    )
}
