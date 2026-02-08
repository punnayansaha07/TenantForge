'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'

export interface Product {
    id: string
    organization_id: string
    name: string
    slug: string
    description?: string
    status: 'active' | 'suspended' | 'deleted'
    supabase_url: string
    // We don't return encrypted keys to frontend list view
    created_at: string
    updated_at: string
}

export function useProducts(organizationId: string | undefined) {
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        if (!organizationId) return

        let channel: RealtimeChannel

        const fetchProducts = async () => {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('organization_id', organizationId)
                .neq('status', 'deleted')
                .order('created_at', { ascending: false })

            if (!error && data) {
                setProducts(data as Product[])
            }
            setLoading(false)
        }

        fetchProducts()

        // Subscribe to real-time product updates
        channel = supabase
            .channel(`products:${organizationId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'products',
                    filter: `organization_id=eq.${organizationId}`,
                },
                (payload) => {
                    if (payload.eventType === 'INSERT') {
                        setProducts((prev) => [payload.new as Product, ...prev])
                    } else if (payload.eventType === 'UPDATE') {
                        setProducts((prev) =>
                            prev.map((p) => (p.id === payload.new.id ? (payload.new as Product) : p))
                        )
                    } else if (payload.eventType === 'DELETE') {
                        setProducts((prev) => prev.filter((p) => p.id !== payload.old.id))
                    }
                }
            )
            .subscribe()

        return () => {
            if (channel) supabase.removeChannel(channel)
        }
    }, [organizationId])

    return {
        products,
        loading,
    }
}
