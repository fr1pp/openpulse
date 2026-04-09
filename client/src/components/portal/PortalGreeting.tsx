interface PortalGreetingProps {
  firstName: string | undefined;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getWellnessNote(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Here's how you're starting your day";
  if (hour < 18) return "Here's how you're doing today";
  return "Here's how you're doing this evening";
}

export function PortalGreeting({ firstName }: PortalGreetingProps) {
  const greeting = getGreeting();
  const wellnessNote = getWellnessNote();

  return (
    <div className="mb-12">
      {/* Time-aware greeting with patient name — large, warm, personal */}
      <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-foreground md:text-4xl">
        {greeting}
        {firstName && (
          <>
            , <span className="text-primary">{firstName}</span>
          </>
        )}
      </h1>
      <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-muted-foreground">
        {wellnessNote}
      </p>
    </div>
  );
}
