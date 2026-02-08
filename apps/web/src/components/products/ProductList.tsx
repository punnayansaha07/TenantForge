'use client'

import { useProducts } from '@/hooks/useProducts'
import { Plus, Box, ExternalLink, Settings } from 'lucide-react'
import Link from 'next/link'

interface ProductListProps {
    organizationId: string
}

export function ProductList({ organizationId }: ProductListProps) {
    const { products, loading } = useProducts(organizationId)

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Products</h1>
                    <p className="text-gray-500 mt-1">Manage your SaaS products</p>
                </div>
                <Link
                    href={`/dashboard/${organizationId}/products/new`}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                    <Plus className="h-5 w-5" />
                    New Product
                </Link>
            </div>

            {products.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200 border-dashed">
                    <Box className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                        No products yet
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-sm mx-auto">
                        Create your first product to start building your multi-tenant SaaS application.
                    </p>
                    <Link
                        href={`/dashboard/${organizationId}/products/new`}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
                    >
                        <Plus className="h-4 w-4" />
                        Create Product
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map((product) => (
                        <div
                            key={product.id}
                            className="bg-white p-6 rounded-lg border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all group"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <Box className="h-5 w-5 text-blue-600" />
                                </div>
                                <div className="flex gap-2">
                                    <Link
                                        href={`/dashboard/${organizationId}/products/${product.id}`}
                                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                    >
                                        <Settings className="h-4 w-4" />
                                    </Link>
                                </div>
                            </div>

                            <h3 className="font-semibold text-gray-900 mb-1">
                                {product.name}
                            </h3>
                            <p className="text-sm text-gray-500 font-mono mb-3">
                                {product.slug}
                            </p>

                            {product.description && (
                                <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                                    {product.description}
                                </p>
                            )}

                            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                                <span>{new Date(product.created_at).toLocaleDateString()}</span>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${product.status === 'active'
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-gray-100 text-gray-700'
                                    }`}>
                                    {product.status}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
