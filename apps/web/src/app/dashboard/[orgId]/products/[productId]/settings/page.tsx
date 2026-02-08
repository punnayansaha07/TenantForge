'use client'

import { CredentialsManager } from '@/components/products/CredentialsManager'

export default function ProductSettingsPage({
    params,
}: {
    params: { productId: string }
}) {
    return (
        <div className="max-w-3xl">
            <CredentialsManager productId={params.productId} />
        </div>
    )
}
