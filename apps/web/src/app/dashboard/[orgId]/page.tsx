import { ProductList } from '@/components/products/ProductList'

export default function OrganizationDashboardPage({
    params,
}: {
    params: { orgId: string }
}) {
    return <ProductList organizationId={params.orgId} />
}
