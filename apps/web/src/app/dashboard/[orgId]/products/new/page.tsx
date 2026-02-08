'use client'

import { ProductForm } from '@/components/products/ProductForm'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function NewProductPage({
    params,
}: {
    params: { orgId: string }
}) {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Link
                    href={`/dashboard/${params.orgId}`}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                    <ArrowLeft className="h-5 w-5 text-gray-500" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Create New Product</h1>
                    <p className="text-gray-500">
                        Set up a new SaaS product with its own database and billing
                    </p>
                </div>
            </div>

            <ProductForm organizationId={params.orgId} />
        </div>
    )
}
