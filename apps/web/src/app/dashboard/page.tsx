'use client'

import { createClient } from '@/utils/supabase/client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Building, Plus, Loader2 } from 'lucide-react'

export default function DashboardPage() {
    const router = useRouter()
    const supabase = createClient()
    const [loading, setLoading] = useState(true)
    const [creating, setCreating] = useState(false)
    const [orgName, setOrgName] = useState('')
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        const checkOrgs = async () => {
            const { data: orgs } = await supabase
                .from('organizations')
                .select('id')
                .limit(1)

            if (orgs && orgs.length > 0) {
                router.replace(`/dashboard/${orgs[0].id}`)
            } else {
                setLoading(false)
            }
        }
        checkOrgs()
    }, [router, supabase])

    const handleCreateOrg = async (e: React.FormEvent) => {
        e.preventDefault()
        setCreating(true)
        setError(null)

        try {
            const slug = orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-')

            // Use RPC to create organization and membership transactionally
            const { data, error: rpcError } = await supabase.rpc('create_new_organization', {
                org_name: orgName,
                org_slug: slug
            })

            if (rpcError) throw rpcError
            if (data && !data.success) throw new Error(data.error)

            const orgId = data.organization_id

            // 3. Refresh and Redirect
            router.refresh()
            router.replace(`/dashboard/${orgId}`)

        } catch (err: any) {
            setError(err.message)
            setCreating(false)
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[50vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
        )
    }

    return (
        <div className="max-w-md mx-auto mt-20 p-6 bg-white rounded-lg border border-gray-200 shadow-sm">
            <div className="text-center mb-8">
                <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Building className="h-6 w-6 text-blue-600" />
                </div>
                <h1 className="text-2xl font-bold text-gray-900">Welcome to TenantForge</h1>
                <p className="text-gray-600 mt-2">
                    Create your first organization to get started.
                </p>
            </div>

            <form onSubmit={handleCreateOrg} className="space-y-4">
                <div>
                    <label htmlFor="orgName" className="block text-sm font-medium text-gray-700 mb-1">
                        Organization Name
                    </label>
                    <input
                        id="orgName"
                        type="text"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        placeholder="Acme Corp"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                    />
                </div>

                {error && (
                    <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
                        {error}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={creating || !orgName.trim()}
                    className="w-full flex items-center justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {creating ? (
                        <>
                            <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                            Creating...
                        </>
                    ) : (
                        <>
                            <Plus className="-ml-1 mr-2 h-4 w-4" />
                            Create Organization
                        </>
                    )}
                </button>
            </form>
        </div>
    )
}
