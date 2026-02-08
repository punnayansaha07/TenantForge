'use client'

import Link from 'next/link'
import { useParams, usePathname } from 'next/navigation'
import {
    Database,
    Settings,
    CreditCard,
    LayoutDashboard,
    ArrowLeft
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'

export default function ProductLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const params = useParams()
    const pathname = usePathname()
    const [productName, setProductName] = useState('Product')
    const supabase = createClient()

    // Derived IDs
    const orgId = params.orgId as string
    const productId = params.productId as string

    useEffect(() => {
        const fetchProduct = async () => {
            const { data } = await supabase
                .from('products')
                .select('name')
                .eq('id', productId)
                .single()

            if (data) setProductName(data.name)
        }
        fetchProduct()
    }, [productId, supabase])

    const tabs = [
        { name: 'Overview', href: '', icon: LayoutDashboard },
        { name: 'Schema', href: '/schema', icon: Database },
        { name: 'Backups', href: '/backups', icon: Database }, // Re-using Database icon or maybe Save?
        { name: 'Billing', href: '/billing', icon: CreditCard },
        { name: 'Settings', href: '/settings', icon: Settings },
    ]

    return (
        <div>
            {/* Minimal Header */}
            <div className="bg-white border-b border-gray-200 px-6 py-4 mb-6">
                <div className="flex items-center gap-4 mb-4">
                    <Link
                        href={`/dashboard/${orgId}`}
                        className="text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to Products
                    </Link>
                </div>
                <h1 className="text-2xl font-bold text-gray-900">{productName}</h1>

                <div className="flex gap-6 mt-6">
                    {tabs.map((tab) => {
                        const active = pathname === `/dashboard/${orgId}/products/${productId}${tab.href}`
                        return (
                            <Link
                                key={tab.name}
                                href={`/dashboard/${orgId}/products/${productId}${tab.href}`}
                                className={`flex items-center gap-2 pb-2 text-sm font-medium border-b-2 transition-colors ${active
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                            >
                                <tab.icon className="h-4 w-4" />
                                {tab.name}
                            </Link>
                        )
                    })}
                </div>
            </div>

            {/* Content */}
            <div className="px-6">
                {children}
            </div>
        </div>
    )
}
