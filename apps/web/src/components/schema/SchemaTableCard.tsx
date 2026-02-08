'use client'

import { SchemaTable, SchemaField } from '@/hooks/useSchema'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CreateFieldDialog } from '@/components/schema/CreateFieldDialog'
import { Key, Type, Calendar, Hash, FileJson, ToggleLeft, Database, MoreVertical } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface SchemaTableCardProps {
    table: SchemaTable
    onCreateField: (tableId: string, data: any) => Promise<boolean>
}

const TypeIcon = ({ type }: { type: string }) => {
    switch (type) {
        case 'text': return <Type className="h-3 w-3 text-gray-500" />
        case 'number': return <Hash className="h-3 w-3 text-gray-500" />
        case 'boolean': return <ToggleLeft className="h-3 w-3 text-gray-500" />
        case 'date': return <Calendar className="h-3 w-3 text-gray-500" />
        case 'json': return <FileJson className="h-3 w-3 text-gray-500" />
        default: return <Database className="h-3 w-3 text-gray-500" />
    }
}

export function SchemaTableCard({ table, onCreateField }: SchemaTableCardProps) {
    return (
        <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
            <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                <div>
                    <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                        <Database className="h-4 w-4 text-blue-600" />
                        {table.display_name}
                    </h3>
                    <p className="text-xs text-gray-500 font-mono mt-0.5">{table.table_name}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400">
                    <MoreVertical className="h-4 w-4" />
                </Button>
            </div>

            <div className="flex-1 overflow-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 bg-gray-50/50 uppercase">
                        <tr>
                            <th className="px-4 py-2 font-medium">Field</th>
                            <th className="px-4 py-2 font-medium">Type</th>
                            <th className="px-4 py-2 font-medium text-right">Opts</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {/* Default ID Field */}
                        <tr className="bg-gray-50/30">
                            <td className="px-4 py-2 font-medium text-gray-600 flex items-center gap-2">
                                <Key className="h-3 w-3 text-amber-500" />
                                id
                            </td>
                            <td className="px-4 py-2 text-gray-500">uuid</td>
                            <td className="px-4 py-2 text-right text-xs text-gray-400">PK</td>
                        </tr>

                        {table.fields?.map((field) => (
                            <tr key={field.id} className="group hover:bg-gray-50 transition-colors">
                                <td className="px-4 py-2 font-medium text-gray-700">
                                    {field.display_name}
                                    <div className="text-[10px] text-gray-400 font-normal font-mono">{field.field_name}</div>
                                </td>
                                <td className="px-4 py-2 text-gray-500 flex items-center gap-2">
                                    <TypeIcon type={field.field_type} />
                                    {field.field_type}
                                </td>
                                <td className="px-4 py-2 text-right">
                                    {field.is_required && <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded">Req</span>}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="p-2 border-t border-gray-100 bg-gray-50/30">
                <CreateFieldDialog tableId={table.id} onCreate={onCreateField} />
            </div>
        </div>
    )
}
