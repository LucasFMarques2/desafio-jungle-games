import { Link } from '@tanstack/react-router'
import { MenuIcon } from 'lucide-react'
import { useState } from 'react'
import { ComingSoon } from '@/shared/components/coming-soon'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import type { NavSection } from './navigation'

interface MobileNavDrawerProps {
  section: NavSection
}

const itemClass = 'block rounded-md px-3 py-3 text-left text-base w-full'

/** Menu do tablet (768–1023px). O Sheet cuida do foco: prende dentro do drawer e devolve ao fechar. */
export function MobileNavDrawer({ section }: MobileNavDrawerProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu" />
        }
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="right" className="w-72 bg-surface-card">
        <SheetHeader>
          <SheetTitle className="text-sm font-bold tracking-[1.4px]">KURIO</SheetTitle>
        </SheetHeader>
        <nav aria-label="Principal" className="px-2">
          <ul className="flex flex-col gap-1">
            <li>
              <Link
                to="/"
                onClick={close}
                aria-current={section === 'home' ? 'page' : undefined}
                className={cn(
                  itemClass,
                  section === 'home' ? 'font-bold text-text-accent' : 'text-foreground',
                )}
              >
                Início
              </Link>
            </li>
            <li>
              <Link
                to="/"
                hash="catalogo"
                onClick={close}
                aria-current={section === 'market' ? 'page' : undefined}
                className={cn(
                  itemClass,
                  section === 'market' ? 'font-bold text-text-accent' : 'text-foreground',
                )}
              >
                Mercado
              </Link>
            </li>
            <li>
              <ComingSoon label="Criadores" className={cn(itemClass, 'text-foreground')}>
                Criadores
              </ComingSoon>
            </li>
            <li>
              <ComingSoon label="Aprenda" className={cn(itemClass, 'text-foreground')}>
                Aprenda
              </ComingSoon>
            </li>
          </ul>
        </nav>
      </SheetContent>
    </Sheet>
  )
}
