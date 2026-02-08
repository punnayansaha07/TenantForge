'use client'

import { useSchema } from '@/hooks/useSchema'
import { SchemaTableCard } from '@/components/schema/SchemaTableCard'
import { CreateTableDialog } from '@/components/schema/CreateTableDialog'
import { Button } from '@/components/ui/button'
import { Rocket, Loader2, AlertTriangle, Database } from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

interface SchemaBuilderProps {
    productId: string
}

export function SchemaBuilder({ productId }: SchemaBuilderProps) {
    const { tables, loading, error, createTable, createField, deploySchema, refresh } = useSchema(productId)
    const [deploying, setDeploying] = useState(false)
    const [deployMessage, setDeployMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

    const handleDeploy = async () => {
        setDeploying(true)
        setDeployMessage(null)
        try {
            const success = await deploySchema()
            if (success) {
                setDeployMessage({ type: 'success', text: 'Schema deployed successfully to product database!' })
            } else {
                setDeployMessage({ type: 'error', text: 'Failed to deploy schema.' })
            }
        } finally {
            setDeploying(false)
        }
    }

    if (loading && tables.length === 0) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-xl font-semibold text-gray-900">Schema Designer</h2>
                    <p className="text-sm text-gray-500">
                        Define your product's data model. Changes are staged until you deploy.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <CreateTableDialog onCreate={createTable} />
                    <Button
                        onClick={handleDeploy}
                        disabled={deploying}
                        className={deploying ? "bg-gray-400" : "bg-green-600 hover:bg-green-700"}
                    >
                        {deploying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Rocket className="mr-2 h-4 w-4" />}
                        Deploy Schema
                    </Button>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 p-4 rounded-md flex items-center gap-3 text-red-700">
                    <AlertTriangle className="h-5 w-5" />
                    <p>{error}</p>
                </div>
            )}

            {deployMessage && (
                <div className={`p-4 rounded-md flex items-center gap-3 ${deployMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                    }`}>
                    {deployMessage.type === 'success' ? <Database className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
                    <p>{deployMessage.text}</p>
                </div>
            )}

            {tables.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                    <Database className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No tables yet</h3>
                    <p className="text-gray-500 max-w-sm mx-auto mb-6">
                        Start by creating your first table to define the structure of your application's data.
                    </p>
                    <CreateTableDialog onCreate={createTable} />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {tables.map((table) => (
                        <SchemaTableCard
                            key={table.id}
                            table={table}
                            onCreateField={createField}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}
