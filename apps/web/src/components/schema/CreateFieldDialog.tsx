'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Loader2, Plus } from 'lucide-react'

interface CreateFieldDialogProps {
    tableId: string
    onCreate: (tableId: string, data: any) => Promise<boolean>
}

export function CreateFieldDialog({ tableId, onCreate }: CreateFieldDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [fieldName, setFieldName] = useState('')
    const [displayName, setDisplayName] = useState('')
    const [fieldType, setFieldType] = useState('text')
    const [isRequired, setIsRequired] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        try {
            const success = await onCreate(tableId, {
                field_name: fieldName,
                display_name: displayName,
                field_type: fieldType,
                is_required: isRequired
            })
            if (success) {
                setOpen(false)
                setFieldName('')
                setDisplayName('')
                setFieldType('text')
                setIsRequired(false)
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-start text-blue-600 hover:text-blue-700 hover:bg-blue-50">
                    <Plus className="mr-2 h-3 w-3" />
                    Add Field
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Add New Field</DialogTitle>
                        <DialogDescription>
                            Add a column to this table.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="field_display_name" className="text-right">
                                Name
                            </Label>
                            <Input
                                id="field_display_name"
                                value={displayName}
                                onChange={(e) => {
                                    setDisplayName(e.target.value)
                                    setFieldName(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_'))
                                }}
                                className="col-span-3"
                                placeholder="Title"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="field_name" className="text-right">
                                SQL Name
                            </Label>
                            <Input
                                id="field_name"
                                value={fieldName}
                                onChange={(e) => setFieldName(e.target.value)}
                                className="col-span-3"
                                placeholder="title"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="field_type" className="text-right">
                                Type
                            </Label>
                            <div className="col-span-3">
                                <Select value={fieldType} onValueChange={setFieldType}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="text">Text</SelectItem>
                                        <SelectItem value="number">Number</SelectItem>
                                        <SelectItem value="boolean">Boolean</SelectItem>
                                        <SelectItem value="date">Date/Time</SelectItem>
                                        <SelectItem value="json">JSON</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="default_value" className="text-right">
                                Default
                            </Label>
                            <Input
                                id="default_value"
                                // @ts-ignore
                                value={null} // TODO: State for default value
                                onChange={() => { }} // TODO: Handler
                                className="col-span-3"
                                placeholder="Optional default value"
                                disabled={true} // Disabled for now as backend logic for default value validation is complex
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <div className="col-start-2 col-span-3 flex items-center space-x-2">
                                <Checkbox
                                    id="is_required"
                                    checked={isRequired}
                                    onCheckedChange={(checked) => setIsRequired(checked as boolean)}
                                />
                                <label
                                    htmlFor="is_required"
                                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                >
                                    Required field
                                </label>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Add Field
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
