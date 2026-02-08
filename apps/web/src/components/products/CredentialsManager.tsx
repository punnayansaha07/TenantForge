'use client'

import { useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, CheckCircle2, AlertCircle, Eye, EyeOff, Save, RefreshCw } from 'lucide-react'

interface CredentialsManagerProps {
    productId: string
}

export function CredentialsManager({ productId }: CredentialsManagerProps) {
    const supabase = createClient()
    const [loading, setLoading] = useState(false)
    const [validating, setValidating] = useState(false)
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

    // We don't load current credentials for security, only allow overwriting
    const [formData, setFormData] = useState({
        supabase_url: '',
        supabase_anon_key: '',
        supabase_service_key: '',
        stripe_secret_key: '',
        stripe_webhook_secret: '',
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setMessage(null)

        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            // Filter out empty strings to only update what's changed
            const updates = Object.fromEntries(
                Object.entries(formData).filter(([_, v]) => v !== '')
            )

            if (Object.keys(updates).length === 0) {
                setMessage({ type: 'error', text: 'No changes to save' })
                return
            }

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/credentials`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(updates),
            })

            if (!response.ok) throw new Error('Failed to update credentials')

            setMessage({ type: 'success', text: 'Credentials updated successfully' })
            setFormData({
                supabase_url: '',
                supabase_anon_key: '',
                supabase_service_key: '',
                stripe_secret_key: '',
                stripe_webhook_secret: '',
            })
        } catch (err: any) {
            setMessage({ type: 'error', text: err.message })
        } finally {
            setLoading(false)
        }
    }

    const handleValidate = async () => {
        setValidating(true)
        setMessage(null)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/validate-credentials`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                },
            })

            if (!response.ok) throw new Error('Validation failed')
            setMessage({ type: 'success', text: 'All connections verified successfully' })
        } catch (err: any) {
            setMessage({ type: 'error', text: 'Connection validation failed. Check your keys.' })
        } finally {
            setValidating(false)
        }
    }

    return (
        <div className="space-y-8">
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Supabase Connection</h2>
                        <p className="text-sm text-gray-500">Update your product's database credentials</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="supabase_url">Supabase URL</Label>
                        <Input
                            id="supabase_url"
                            name="supabase_url"
                            placeholder="https://xxx.supabase.co"
                            value={formData.supabase_url}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="supabase_anon_key">Anon Key</Label>
                            <Input
                                id="supabase_anon_key"
                                name="supabase_anon_key"
                                type="password"
                                placeholder="Update anon key..."
                                value={formData.supabase_anon_key}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="supabase_service_key">Service Role Key</Label>
                            <Input
                                id="supabase_service_key"
                                name="supabase_service_key"
                                type="password"
                                placeholder="Update service role key..."
                                value={formData.supabase_service_key}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Stripe Integration</h2>
                        <p className="text-sm text-gray-500">Manage billing API keys</p>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="stripe_secret_key">Stripe Secret Key</Label>
                        <Input
                            id="stripe_secret_key"
                            name="stripe_secret_key"
                            type="password"
                            placeholder="sk_test_..."
                            value={formData.stripe_secret_key}
                            onChange={handleChange}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="stripe_webhook_secret">Webhook Secret</Label>
                        <Input
                            id="stripe_webhook_secret"
                            name="stripe_webhook_secret"
                            type="password"
                            placeholder="whsec_..."
                            value={formData.stripe_webhook_secret}
                            onChange={handleChange}
                        />
                    </div>
                </div>
            </div>

            {message && (
                <div className={`p-4 rounded-md flex items-center gap-2 text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                    {message.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    {message.text}
                </div>
            )}

            <div className="flex items-center gap-4">
                <Button onClick={handleUpdate} disabled={loading || validating}>
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Save Changes
                </Button>

                <Button variant="outline" onClick={handleValidate} disabled={loading || validating}>
                    {validating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
                    Test Connections
                </Button>
            </div>
        </div>
    )
}
