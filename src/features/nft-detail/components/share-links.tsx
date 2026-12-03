import { MailIcon } from 'lucide-react'
import { LinkedinIcon, TwitterIcon } from '@/shared/icons/icons'

interface ShareLinksProps {
  name: string
}

/** Compartilhamento por links reais (abrem em nova aba / no app de e-mail). */
export function ShareLinks({ name }: ShareLinksProps) {
  const url = typeof window === 'undefined' ? '' : window.location.href.split('?')[0]
  const text = `${name} na Kurio`
  const links = [
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url ?? '')}`,
      Icon: LinkedinIcon,
    },
    {
      label: 'e-mail',
      href: `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url ?? '')}`,
      Icon: MailIcon,
    },
    {
      label: 'X (Twitter)',
      href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url ?? '')}`,
      Icon: TwitterIcon,
    },
  ]

  return (
    <div className="flex items-center gap-2">
      <p className="text-[15px] leading-4 font-bold text-foreground">Compartilhar este NFT:</p>
      <ul className="flex items-center gap-1">
        {links.map(({ label, href, Icon }) => (
          <li key={label}>
            <a
              href={href}
              target={href.startsWith('mailto:') ? undefined : '_blank'}
              rel="noopener noreferrer"
              aria-label={`Compartilhar por ${label}${href.startsWith('mailto:') ? '' : ' (abre em nova aba)'}`}
              className="grid size-7 place-items-center rounded-sm text-foreground transition-colors hover:text-text-accent"
            >
              <Icon aria-hidden="true" className="size-[22px]" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
