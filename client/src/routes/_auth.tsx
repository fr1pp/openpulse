import { createFileRoute, redirect, Outlet } from '@tanstack/react-router'
import { TopNav } from '@/components/layout/TopNav'
import { PageBreadcrumb } from '@/components/layout/PageBreadcrumb'

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated || context.auth.user?.role !== 'healthcare_pro') {
      throw redirect({
        to: '/login',
        search: { redirect: location.href },
      })
    }
  },
  component: AuthLayout,
})

function AuthLayout() {
  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <div className="pt-14 pb-0">
        <div className="mx-auto max-w-7xl p-6">
          <div className="mb-4">
            <PageBreadcrumb />
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  )
}
