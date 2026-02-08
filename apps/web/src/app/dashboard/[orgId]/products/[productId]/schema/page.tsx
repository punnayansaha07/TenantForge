'use client'

import { SchemaBuilder } from '@/components/schema/SchemaBuilder'

export default function ProductSchemaPage({
    params,
}: {
    params: { productId: string }
}) {
    return <SchemaBuilder productId={params.productId} />
}
