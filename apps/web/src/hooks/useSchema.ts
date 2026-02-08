'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/utils/supabase/client'

export interface SchemaField {
    id: string
    field_name: string
    display_name: string
    field_type: 'text' | 'number' | 'boolean' | 'date' | 'uuid' | 'json' | 'relation'
    is_required: boolean
    is_unique: boolean
    default_value?: string
    relation_table_id?: string
    relation_type?: 'one_to_one' | 'one_to_many' | 'many_to_many'
}

export interface SchemaTable {
    id: string
    table_name: string
    display_name: string
    description?: string
    enable_rls: boolean
    fields?: SchemaField[]
}

export function useSchema(productId: string) {
    const [tables, setTables] = useState<SchemaTable[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const supabase = createClient()

    const fetchSchema = useCallback(async () => {
        setLoading(true)
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            // Fetch tables
            const { data: tablesData, error: tablesError } = await supabase
                .from('schema_tables')
                .select('*')
                .eq('product_id', productId)
                .order('created_at', { ascending: true })

            if (tablesError) throw tablesError

            // Fetch fields for all tables
            if (tablesData && tablesData.length > 0) {
                const tableIds = tablesData.map(t => t.id)
                const { data: fieldsData, error: fieldsError } = await supabase
                    .from('schema_fields')
                    .select('*')
                    .in('schema_table_id', tableIds)
                    .order('created_at', { ascending: true })

                if (fieldsError) throw fieldsError

                // Merge fields into tables
                const tablesWithFields = tablesData.map(table => ({
                    ...table,
                    fields: fieldsData?.filter(f => f.schema_table_id === table.id) || []
                }))

                setTables(tablesWithFields)
            } else {
                setTables([])
            }
        } catch (err: any) {
            console.error('Error fetching schema:', err)
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }, [productId, supabase])

    useEffect(() => {
        if (productId) fetchSchema()
    }, [productId, fetchSchema])

    const createTable = async (data: { table_name: string; display_name: string; description?: string }) => {
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/schema/tables`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(data),
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.message || 'Failed to create table')
            }

            await fetchSchema() // Refresh
            return true
        } catch (err: any) {
            setError(err.message)
            return false
        }
    }

    const createField = async (tableId: string, data: any) => {
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/schema/tables/${tableId}/fields`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(data),
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.message || 'Failed to create field')
            }

            await fetchSchema() // Refresh
            return true
        } catch (err: any) {
            setError(err.message)
            return false
        }
    }

    const deploySchema = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession()
            if (!session) throw new Error('Not authenticated')

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${productId}/schema/deploy`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${session.access_token}`,
                },
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.message || 'Failed to deploy schema')
            }

            return true
        } catch (err: any) {
            setError(err.message)
            return false
        }
    }

    return {
        tables,
        loading,
        error,
        createTable,
        createField,
        deploySchema,
        refresh: fetchSchema
    }
}
