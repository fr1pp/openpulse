import { createFileRoute, redirect, Outlet } from '@tanstack/react-router'
import { TopNav } from '@/components/layout/TopNav'
import { PageBreadcrumb } from '@/components/layout/PageBreadcrumb'

export const Route = createFileRoute('/_auth')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated || context.auth.user?.role !== 'clinician') {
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
      <main className="pt-14">
        <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
          <div className="mb-5">
            <PageBreadcrumb />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  )
}
