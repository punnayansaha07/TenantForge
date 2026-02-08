'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Loader2, Archive, RotateCcw, CheckCircle2, AlertTriangle, Play } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface Backup {
    id: string
    created_at: string
    size: string
    status: 'completed' | 'failed' | 'in_progress'
}

interface BackupManagerProps {
    productId: string
}

export function BackupManager({ productId }: BackupManagerProps) {
    const [backups, setBackups] = useState<Backup[]>([])
    const [loading, setLoading] = useState(true)
    const [scheduling, setScheduling] = useState(false)
    const [restoring, setRestoring] = useState<string | null>(null)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
    const supabase = createClient()

    const fetchBackups = async () => {
        setLoading(true)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) return

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/backups`, {
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                },
            })

            if (response.ok) {
                const data = await response.json()
                setBackups(data)
            }
        } catch (error) {
            console.error('Error fetching backups:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchBackups()
    }, [productId])

    const handleScheduleBackup = async () => {
        setScheduling(true)
        setMessage(null)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/backups/schedule`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ schedule: 'daily' }), // Default for now
            })

            if (!response.ok) throw new Error('Failed to schedule backup')

            setMessage({ type: 'success', text: 'Backup scheduled successfully' })
            await fetchBackups()
        } catch (err: any) {
            setMessage({ type: 'error', text: err.message })
        } finally {
            setScheduling(false)
        }
    }

    const handleRestore = async (backupId: string) => {
        if (!confirm('WARNING: restoring will overwrite current data. Continue?')) return

        setRestoring(backupId)
        setMessage(null)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/backups/${backupId}/restore`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                },
            })

            if (!response.ok) throw new Error('Failed to initiate restore')

            setMessage({ type: 'success', text: 'Restore process initiated' })
        } catch (err: any) {
            setMessage({ type: 'error', text: err.message })
        } finally {
            setRestoring(null)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-semibold text-gray-900">Database Backups</h2>
                    <p className="text-sm text-gray-500">
                        Manage automated backups and restore points for your product database.
                    </p>
                </div>
                <Button onClick={handleScheduleBackup} disabled={scheduling}>
                    {scheduling ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
                    Trigger Backup Now
                </Button>
            </div>

            {message && (
                <Alert variant={message.type === 'error' ? "destructive" : "default"} className={message.type === 'success' ? "bg-green-50 text-green-700 border-green-200" : ""}>
                    {message.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                    <AlertTitle>{message.type === 'success' ? 'Success' : 'Error'}</AlertTitle>
                    <AlertDescription>{message.text}</AlertDescription>
                </Alert>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Backup History</CardTitle>
                    <CardDescription>
                        Recent backups available for restoration.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex justify-center p-8">
                            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                        </div>
                    ) : backups.length === 0 ? (
                        <div className="text-center py-12 text-gray-500">
                            <Archive className="h-12 w-12 mx-auto mb-3 opacity-20" />
                            <p>No backups found</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Size</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {backups.map((backup) => (
                                    <TableRow key={backup.id}>
                                        <TableCell className="font-medium">
                                            {formatDistanceToNow(new Date(backup.created_at), { addSuffix: true })}
                                            <div className="text-xs text-gray-400">{new Date(backup.created_at).toLocaleString()}</div>
                                        </TableCell>
                                        <TableCell>{backup.size}</TableCell>
                                        <TableCell>
                                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${backup.status === 'completed' ? 'bg-green-100 text-green-700' :
                                                    backup.status === 'failed' ? 'bg-red-100 text-red-700' :
                                                        'bg-yellow-100 text-yellow-700'
                                                }`}>
                                                {backup.status}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleRestore(backup.id)}
                                                disabled={restoring === backup.id}
                                            >
                                                {restoring === backup.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3 mr-1" />}
                                                Restore
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
