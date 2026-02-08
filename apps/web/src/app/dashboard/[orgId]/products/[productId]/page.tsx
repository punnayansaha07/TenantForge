export default function ProductOverviewPage() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Schema Stats</h3>
                <div className="text-3xl font-bold text-gray-900">0</div>
                <p className="text-sm text-gray-500">Tables defined</p>
            </div>

            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 mb-2">API Requests</h3>
                <div className="text-3xl font-bold text-gray-900">0</div>
                <p className="text-sm text-gray-500">Last 24 hours</p>
            </div>

            <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Active Users</h3>
                <div className="text-3xl font-bold text-gray-900">0</div>
                <p className="text-sm text-gray-500">Current users</p>
            </div>
        </div>
    )
}
