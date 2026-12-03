import { HeartIcon } from 'lucide-react'
import { useAuthDialog } from '@/features/auth/hooks/use-auth-dialog'
import { useSession } from '@/features/auth/hooks/use-auth'
import { cn } from '@/shared/lib/utils'
import { useFavoriteIds, useToggleFavorite } from '../hooks/use-favorites'

interface FavoriteButtonProps {
  nftId: string
  nftName: string
  /** icon: só o coração (cards e topo do detalhe no mobile) · labeled: botão "Favoritar" do detalhe */
  variant?: 'icon' | 'labeled'
  className?: string
}

/**
 * Favoritar. Visitante: abre o login (e volta para a mesma página).
 * Logado: muda na hora (otimista); se a API falhar, volta ao estado anterior e avisa.
 */
export function FavoriteButton({
  nftId,
  nftName,
  variant = 'icon',
  className,
}: FavoriteButtonProps) {
  const { isAuthenticated } = useSession()
  const favoriteIds = useFavoriteIds()
  const toggle = useToggleFavorite()
  const { open } = useAuthDialog()
  const favorite = favoriteIds.has(nftId)

  function handleClick() {
    if (!isAuthenticated) {
      void open('entrar', { motivo: 'login-necessario' })
      return
    }
    toggle.mutate({ nftId, favorite: !favorite })
  }

  const label = favorite ? `Remover ${nftName} dos favoritos` : `Favoritar ${nftName}`
  const icon = (
    <HeartIcon
      aria-hidden="true"
      className={cn('size-4 transition-transform', favorite && 'scale-110 fill-current')}
    />
  )

  if (variant === 'labeled') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={favorite}
        aria-label={label}
        className={cn(
          'flex h-10 w-[130px] items-center justify-center gap-2 rounded-[6px] border border-primary text-sm leading-5 font-medium text-text-accent transition-colors hover:bg-primary/10',
          favorite && 'bg-primary/10',
          className,
        )}
      >
        {icon}
        {favorite ? 'Favoritado' : 'Favoritar'}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={favorite}
      aria-label={label}
      className={cn('grid place-items-center text-primary transition-colors', className)}
    >
      {icon}
    </button>
  )
}
