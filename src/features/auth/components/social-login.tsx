import { ComingSoon } from '@/shared/components/coming-soon'

const providers = [
  { id: 'google', name: 'Google', initial: 'G' },
  { id: 'facebook', name: 'Facebook', initial: 'f' },
]

/** Login social do Figma: fora do escopo do desafio, então avisa "em breve" em vez de fingir. */
export function SocialLogin() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-xs text-foreground">
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        Ou continue com
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </div>
      {providers.map((provider) => (
        <ComingSoon
          key={provider.id}
          label={`Continuar com ${provider.name}`}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-[6px] border border-border text-xs text-text-secondary"
        >
          <span
            aria-hidden="true"
            className="grid size-5 place-items-center rounded-full bg-foreground text-[11px] font-bold text-ink"
          >
            {provider.initial}
          </span>
          Continuar com {provider.name}
        </ComingSoon>
      ))}
    </div>
  )
}
