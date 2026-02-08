'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'

export interface UserPresence {
    id: string
    user_id: string
    organization_id: string
    status: 'online' | 'away' | 'offline'
    last_seen: string
    metadata?: any
}

export function usePresence(organizationId: string | undefined) {
    const [presence, setPresence] = useState<UserPresence[]>([])
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        if (!organizationId) return

        let channel: RealtimeChannel

        const fetchPresence = async () => {
            const { data, error } = await supabase
                .from('user_presence')
                .select('*')
                .eq('organization_id', organizationId)
                .in('status', ['online', 'away'])

            if (!error && data) {
                setPresence(data)
            }
            setLoading(false)
        }

        fetchPresence()

        // Subscribe to real-time presence updates
        channel = supabase
            .channel(`presence:${organizationId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'user_presence',
                    filter: `organization_id=eq.${organizationId}`,
                },
                (payload) => {
                    if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
                        const newPresence = payload.new as UserPresence
                        if (newPresence.status === 'offline') {
                            setPresence((prev) => prev.filter((p) => p.user_id !== newPresence.user_id))
                        } else {
                            setPresence((prev) => {
                                const exists = prev.find((p) => p.user_id === newPresence.user_id)
                                if (exists) {
                                    return prev.map((p) => (p.user_id === newPresence.user_id ? newPresence : p))
                                }
                                return [...prev, newPresence]
                            })
                        }
                    } else if (payload.eventType === 'DELETE') {
                        setPresence((prev) => prev.filter((p) => p.id !== payload.old.id))
                    }
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [organizationId, supabase])

    const updateStatus = async (status: 'online' | 'away' | 'offline', metadata?: any) => {
        if (!organizationId) return

        await supabase.rpc('update_presence', {
            p_organization_id: organizationId,
            p_status: status,
            p_metadata: metadata,
        })
    }

    return {
        presence,
        loading,
        onlineCount: presence.filter((p) => p.status === 'online').length,
        updateStatus,
    }
}
