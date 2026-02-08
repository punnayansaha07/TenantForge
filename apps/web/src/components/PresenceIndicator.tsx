'use client'

import { usePresence } from '@/hooks/usePresence'
import { useEffect } from 'react'

interface PresenceIndicatorProps {
    organizationId: string
    showCount?: boolean
}

export function PresenceIndicator({ organizationId, showCount = true }: PresenceIndicatorProps) {
    const { presence, onlineCount, updateStatus } = usePresence(organizationId)

    useEffect(() => {
        // Set user as online when component mounts
        updateStatus('online')

        // Set user as offline when component unmounts
        return () => {
            updateStatus('offline')
        }
    }, [organizationId])

    // Update presence on visibility change
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden) {
                updateStatus('away')
            } else {
                updateStatus('online')
            }
        }

        document.addEventListener('visibilitychange', handleVisibilityChange)
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange)
        }
    }, [organizationId])

    if (!showCount) {
        return null
    }

    return (
        <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="flex items-center gap-1">
                <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                <span>{onlineCount} online</span>
            </div>
        </div>
    )
}
