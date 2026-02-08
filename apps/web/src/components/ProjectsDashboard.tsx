'use client'

import { useRealtimeProjects } from '@/hooks/useRealtimeProjects'
import { usePresence } from '@/hooks/usePresence'
import { PresenceIndicator } from '@/components/PresenceIndicator'
import { Plus, Folder } from 'lucide-react'
import { useState } from 'react'

interface ProjectsDashboardProps {
    organizationId: string
}

export function ProjectsDashboard({ organizationId }: ProjectsDashboardProps) {
    const { projects, loading } = useRealtimeProjects(organizationId)
    const [isCreating, setIsCreating] = useState(false)

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header with Presence */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
                    <PresenceIndicator organizationId={organizationId} showCount />
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                    <Plus className="h-5 w-5" />
                    New Project
                </button>
            </div>

            {/* Projects Grid */}
            {projects.length === 0 ? (
                <div className="text-center py-12">
                    <Folder className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No projects yet
                    </h3>
                    <p className="text-gray-600 mb-4">
                        Get started by creating your first project
                    </p>
                    <button
                        onClick={() => setIsCreating(true)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Create Project
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {projects.map((project) => (
                        <div
                            key={project.id}
                            className="bg-white p-6 rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all cursor-pointer"
                        >
                            <div className="flex items-start gap-3">
                                <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <Folder className="h-5 w-5 text-blue-600" />
                                </div>
                                <div className="flex-1">
                                    <h3 className="font-semibold text-gray-900 mb-1">
                                        {project.name}
                                    </h3>
                                    {project.description && (
                                        <p className="text-sm text-gray-600 line-clamp-2">
                                            {project.description}
                                        </p>
                                    )}
                                    <p className="text-xs text-gray-400 mt-2">
                                        {new Date(project.created_at).toLocaleDateString()}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
