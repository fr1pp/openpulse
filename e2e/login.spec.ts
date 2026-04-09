import { test, expect } from '@playwright/test'

test.describe('Login page', () => {
  test('renders the login form', async ({ page }) => {
    await page.goto('/login')

    await expect(page.getByLabel(/email address/i)).toBeVisible()
    await expect(page.getByLabel(/password/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /sign in/i })).toBeVisible()
  })

  test('shows validation error for invalid email format after blur', async ({ page }) => {
    await page.goto('/login')

    const emailInput = page.getByLabel(/email address/i)
    await emailInput.fill('not-an-email')
    await emailInput.blur()

    // LoginForm renders a role="alert" p tag when isTouched + errors.length > 0
    await expect(page.getByRole('alert').first()).toBeVisible()
  })
})
