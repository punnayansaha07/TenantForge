'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'

export interface Project {
    id: string
    organization_id: string
    name: string
    description?: string
    created_by: string
    created_at: string
    updated_at: string
}

export function useRealtimeProjects(organizationId: string | undefined) {
    const [projects, setProjects] = useState<Project[]>([])
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        if (!organizationId) return

        let channel: RealtimeChannel

        const fetchProjects = async () => {
            const { data, error } = await supabase
                .from('projects')
                .select('*')
                .eq('organization_id', organizationId)
                .order('created_at', { ascending: false })

            if (!error && data) {
                setProjects(data)
            }
            setLoading(false)
        }

        fetchProjects()

        // Subscribe to real-time project updates
        channel = supabase
            .channel(`projects:${organizationId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'projects',
                    filter: `organization_id=eq.${organizationId}`,
                },
                (payload) => {
                    setProjects((prev) => [payload.new as Project, ...prev])
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'projects',
                    filter: `organization_id=eq.${organizationId}`,
                },
                (payload) => {
                    setProjects((prev) =>
                        prev.map((p) => (p.id === payload.new.id ? (payload.new as Project) : p))
                    )
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'DELETE',
                    schema: 'public',
                    table: 'projects',
                    filter: `organization_id=eq.${organizationId}`,
                },
                (payload) => {
                    setProjects((prev) => prev.filter((p) => p.id !== payload.old.id))
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [organizationId, supabase])

    return {
        projects,
        loading,
    }
}
