'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

interface ProductFormProps {
    organizationId: string
}

export function ProductForm({ organizationId }: ProductFormProps) {
    const router = useRouter()
    const supabase = createClient()
    const [loading, setLoading] = useState(false)
    const [step, setStep] = useState(1)
    const [error, setError] = useState<string | null>(null)

    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        description: '',
        supabase_url: '',
        supabase_anon_key: '',
        supabase_service_key: '',
        stripe_secret_key: '',
        stripe_webhook_secret: '',
    })

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const validateStep1 = () => {
        if (!formData.name || !formData.slug) {
            setError('Name and Slug are required')
            return false
        }
        setError(null)
        return true
    }

    const validateStep2 = () => {
        if (!formData.supabase_url || !formData.supabase_anon_key || !formData.supabase_service_key) {
            setError('All Supabase fields are required')
            return false
        }
        // Basic URL validation
        try {
            new URL(formData.supabase_url)
        } catch {
            setError('Invalid Supabase URL')
            return false
        }
        setError(null)
        return true
    }

    const validateStep3 = () => {
        if (!formData.stripe_secret_key) {
            setError('Stripe Secret Key is required')
            return false
        }
        setError(null)
        return true
    }

    const nextStep = () => {
        if (step === 1 && !validateStep1()) return
        if (step === 2 && !validateStep2()) return
        setStep(step + 1)
    }

    const prevStep = () => setStep(step - 1)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!validateStep3()) return

        setLoading(true)
        setError(null)

        try {
            // Get current session token for API request
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/organization/${organizationId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(formData),
            })

            if (!response.ok) {
                const data = await response.json()
                throw new Error(data.message || 'Failed to create product')
            }

            const product = await response.json()

            // Validate credentials immediately
            await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${product.id}/validate-credentials`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                },
            })

            router.push(`/dashboard/${organizationId}`)
            router.refresh()
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg border border-gray-200 shadow-sm">
            {/* Steps Indicator */}
            <div className="flex items-center justify-center mb-8">
                {[1, 2, 3].map((s) => (
                    <div key={s} className="flex items-center">
                        <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${step >= s ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'
                                }`}
                        >
                            {step > s ? <CheckCircle2 className="h-5 w-5" /> : s}
                        </div>
                        {s < 3 && (
                            <div
                                className={`w-16 h-1 mx-2 ${step > s ? 'bg-blue-600' : 'bg-gray-100'
                                    }`}
                            />
                        )}
                    </div>
                ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-md flex items-center gap-2 text-sm">
                        <AlertCircle className="h-4 w-4" />
                        {error}
                    </div>
                )}

                {step === 1 && (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Product Name</Label>
                            <Input
                                id="name"
                                name="name"
                                placeholder="My SaaS App"
                                value={formData.name}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="slug">Slug</Label>
                            <Input
                                id="slug"
                                name="slug"
                                placeholder="my-saas-app"
                                value={formData.slug}
                                onChange={handleChange}
                                required
                            />
                            <p className="text-xs text-gray-500">
                                Used in URLs and identifiers. Should be unique.
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="description">Description (Optional)</Label>
                            <Input
                                id="description"
                                name="description"
                                placeholder="A brief description of your product"
                                value={formData.description}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4">
                        <div className="bg-blue-50 p-4 rounded-md text-sm text-blue-700 mb-4">
                            Ensure you have a separate Supabase project for this product.
                            You can find these keys in your Supabase Project Settings {'>'} API.
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="supabase_url">Supabase URL</Label>
                            <Input
                                id="supabase_url"
                                name="supabase_url"
                                placeholder="https://xxx.supabase.co"
                                value={formData.supabase_url}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="supabase_anon_key">Anon Key</Label>
                            <Input
                                id="supabase_anon_key"
                                name="supabase_anon_key"
                                type="password"
                                placeholder="public-anon-key"
                                value={formData.supabase_anon_key}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="supabase_service_key">Service Role Key</Label>
                            <Input
                                id="supabase_service_key"
                                name="supabase_service_key"
                                type="password"
                                placeholder="service-role-key"
                                value={formData.supabase_service_key}
                                onChange={handleChange}
                                required
                            />
                            <p className="text-xs text-amber-600">
                                Used for admin operations. Stored securely with AES-256 encryption.
                            </p>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-4">
                        <div className="bg-blue-50 p-4 rounded-md text-sm text-blue-700 mb-4">
                            Stripe keys are required for billing integration.
                            Find them in Stripe Dashboard {'>'} Developers {'>'} API Keys.
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="stripe_secret_key">Stripe Secret Key</Label>
                            <Input
                                id="stripe_secret_key"
                                name="stripe_secret_key"
                                type="password"
                                placeholder="sk_test_..."
                                value={formData.stripe_secret_key}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="stripe_webhook_secret">Webhook Secret (Optional)</Label>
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
                )}

                <div className="flex justify-between pt-4">
                    {step > 1 ? (
                        <Button type="button" variant="outline" onClick={prevStep} disabled={loading}>
                            Back
                        </Button>
                    ) : (
                        <div /> // Spacer
                    )}

                    {step < 3 ? (
                        <Button type="button" onClick={nextStep}>
                            Next
                        </Button>
                    ) : (
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Product
                        </Button>
                    )}
                </div>
            </form>
        </div>
    )
}
