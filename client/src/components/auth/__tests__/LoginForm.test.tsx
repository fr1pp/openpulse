import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LoginForm } from '@/components/auth/LoginForm'

describe('LoginForm', () => {
  it('renders email and password fields', () => {
    render(<LoginForm onSubmit={vi.fn()} isPending={false} error={null} />)
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
  })

  it('shows error alert when error prop is set', () => {
    render(
      <LoginForm onSubmit={vi.fn()} isPending={false} error="Invalid credentials" />
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid credentials')
  })

  it('disables the submit button while pending', () => {
    render(<LoginForm onSubmit={vi.fn()} isPending={true} error={null} />)
    expect(screen.getByRole('button', { name: /signing in/i })).toBeDisabled()
  })

  it('calls onSubmit with email and password on form submit', async () => {
    const user = userEvent.setup()
    const handleSubmit = vi.fn()
    render(<LoginForm onSubmit={handleSubmit} isPending={false} error={null} />)

    await user.type(screen.getByLabelText(/email address/i), 'test@example.com')
    await user.type(screen.getByLabelText(/password/i), 'secret123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(handleSubmit).toHaveBeenCalledWith('test@example.com', 'secret123')
  })
})
