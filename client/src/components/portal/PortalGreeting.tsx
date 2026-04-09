interface PortalGreetingProps {
  firstName: string | undefined
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function getWellnessNote(): string {
  const hour = new Date().getHours()
  if (hour < 12) return "Here's how you're starting your day"
  if (hour < 18) return "Here's how you're doing today"
  return "Here's how you're doing this evening"
}

export function PortalGreeting({ firstName }: PortalGreetingProps) {
  const greeting = getGreeting()
  const wellnessNote = getWellnessNote()

  return (
    <div className="mb-10">
      {/* Time-aware greeting with patient name — large, warm, personal */}
      <h1 className="text-3xl md:text-4xl font-semibold font-display text-foreground leading-tight tracking-tight">
        {greeting}
        {firstName && (
          <>
            ,{' '}
            <span className="text-primary">{firstName}</span>
          </>
        )}
      </h1>
      <p className="text-base text-muted-foreground mt-2 leading-relaxed">{wellnessNote}</p>
    </div>
  )
}
