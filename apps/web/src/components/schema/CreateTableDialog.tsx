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
import { Loader2, Plus } from 'lucide-react'

interface CreateTableDialogProps {
    onCreate: (data: { table_name: string; display_name: string; description?: string }) => Promise<boolean>
}

export function CreateTableDialog({ onCreate }: CreateTableDialogProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [tableName, setTableName] = useState('')
    const [displayName, setDisplayName] = useState('')
    const [description, setDescription] = useState('')

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        try {
            const success = await onCreate({ table_name: tableName, display_name: displayName, description })
            if (success) {
                setOpen(false)
                setTableName('')
                setDisplayName('')
                setDescription('')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    New Table
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Create New Table</DialogTitle>
                        <DialogDescription>
                            Define a new table in your product's schema.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="display_name" className="text-right">
                                Name
                            </Label>
                            <Input
                                id="display_name"
                                value={displayName}
                                onChange={(e) => {
                                    setDisplayName(e.target.value)
                                    // Auto-generate table_name slug
                                    setTableName(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '_'))
                                }}
                                className="col-span-3"
                                placeholder="Tasks"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="table_name" className="text-right">
                                SQL Name
                            </Label>
                            <Input
                                id="table_name"
                                value={tableName}
                                onChange={(e) => setTableName(e.target.value)}
                                className="col-span-3"
                                placeholder="tasks"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="description" className="text-right">
                                Desc
                            </Label>
                            <Input
                                id="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="col-span-3"
                                placeholder="Optional description"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Table
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
