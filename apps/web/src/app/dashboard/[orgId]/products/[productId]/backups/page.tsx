'use client'

import { BackupManager } from '@/components/backups/BackupManager'

export default function BackupsPage({
    params,
}: {
    params: { productId: string }
}) {
    return <BackupManager productId={params.productId} />
}
