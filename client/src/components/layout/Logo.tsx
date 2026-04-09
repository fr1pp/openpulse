import { Link } from '@tanstack/react-router'

export function Logo() {
  return (
    <Link
      to="/"
      className="flex items-center font-semibold tracking-tight text-lg text-foreground hover:opacity-75 transition-opacity duration-200"
      aria-label="openpulse — go to home"
    >
      <span>open</span>
      <span className="text-destructive">pulse</span>
    </Link>
  )
}
