import Link from 'next/link'
import { ArrowRight, Shield, Zap, Users } from 'lucide-react'

export default function Home() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
            {/* Header */}
            <header className="border-b bg-white/80 backdrop-blur-sm">
                <div className="container mx-auto px-4 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <Shield className="h-8 w-8 text-blue-600" />
                        <span className="text-2xl font-bold">TenantForge</span>
                    </div>
                    <div className="flex gap-4">
                        <Link
                            href="/login"
                            className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
                        >
                            Login
                        </Link>
                        <Link
                            href="/signup"
                            className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                            Get Started
                        </Link>
                    </div>
                </div>
            </header>

            {/* Hero */}
            <section className="container mx-auto px-4 py-20 text-center">
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-6xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        Multi-tenant SaaS
                        <br />
                        Done Right
                    </h1>
                    <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
                        Production-ready starter with database-level security, Stripe billing,
                        and everything you need to ship fast.
                    </p>
                    <div className="flex gap-4 justify-center">
                        <Link
                            href="/signup"
                            className="px-8 py-4 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
                        >
                            Start Building
                            <ArrowRight className="h-5 w-5" />
                        </Link>
                        <Link
                            href="https://github.com/yourusername/tenantforge"
                            className="px-8 py-4 border-2 border-gray-300 rounded-lg font-semibold hover:border-gray-400 transition-colors"
                        >
                            View on GitHub
                        </Link>
                    </div>
                </div>
            </section>

            {/* Features */}
            <section className="container mx-auto px-4 py-20">
                <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                        <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                            <Shield className="h-6 w-6 text-blue-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Database-Level Security</h3>
                        <p className="text-gray-600">
                            Supabase RLS policies ensure tenant isolation at the database layer.
                            No data leaks, even with buggy code.
                        </p>
                    </div>

                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                        <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                            <Zap className="h-6 w-6 text-purple-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Stripe-Ready Billing</h3>
                        <p className="text-gray-600">
                            Subscriptions, usage limits, and webhooks all configured.
                            Just add your Stripe keys.
                        </p>
                    </div>

                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
                        <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                            <Users className="h-6 w-6 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">Multi-Org by Default</h3>
                        <p className="text-gray-600">
                            Users can belong to multiple organizations with different roles.
                            Invites and RBAC included.
                        </p>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="border-t bg-white/80 backdrop-blur-sm mt-20">
                <div className="container mx-auto px-4 py-8 text-center text-gray-600">
                    <p>Built with ❤️ for founders who want to ship fast without compromising security.</p>
                </div>
            </footer>
        </div>
    )
}
