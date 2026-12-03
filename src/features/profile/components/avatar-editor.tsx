import { ImageIcon } from 'lucide-react'
import { useId, useRef, useState, type ChangeEvent } from 'react'
import type { Profile } from '@/shared/api/contracts/profile'
import { isApiError } from '@/shared/api/errors'
import { showToast } from '@/shared/lib/toast'
import { useRemoveAvatar, useUpdateAvatar } from '../hooks/use-profile'
import { AVATAR_TYPES, AvatarFileError, resizeAvatar } from '../lib/resize-avatar'

/** Avatar: "Alterar" abre o seletor de arquivo e já envia; "Remover" volta ao ícone padrão. */
export function AvatarEditor({ profile }: { profile: Profile }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const labelId = useId()
  const errorId = `${labelId}-erro`
  const update = useUpdateAvatar()
  const remove = useRemoveAvatar()
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busy = processing || update.isPending || remove.isPending

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Permite escolher o mesmo arquivo de novo depois de um erro
    event.target.value = ''
    if (!file) return
    setError(null)
    setProcessing(true)
    let dataUrl: string
    try {
      dataUrl = await resizeAvatar(file)
    } catch (failure) {
      setError(failure instanceof AvatarFileError ? failure.message : 'Imagem inválida.')
      return
    } finally {
      setProcessing(false)
    }
    update.mutate(dataUrl, {
      onSuccess: () => showToast('Avatar atualizado.'),
      onError: (failure) =>
        setError(isApiError(failure) ? failure.message : 'Não foi possível enviar o avatar.'),
    })
  }

  function handleRemove() {
    setError(null)
    remove.mutate(undefined, {
      onSuccess: () => showToast('Avatar removido.'),
      onError: (failure) => setError(failure.message),
    })
  }

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <p id={labelId} className="text-sm text-foreground">
        Avatar
      </p>
      <div className="flex items-center gap-4">
        <span
          aria-busy={busy || undefined}
          className="grid size-[50px] shrink-0 place-items-center overflow-hidden rounded-full bg-surface-card text-text-accent"
        >
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={`Avatar de ${profile.displayName}`}
              className="size-full object-cover"
            />
          ) : (
            <ImageIcon role="img" aria-label="Sem avatar" className="size-5" />
          )}
        </span>
        <input
          ref={inputRef}
          type="file"
          accept={AVATAR_TYPES.join(',')}
          onChange={(event) => void handleFile(event)}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          aria-describedby={error ? errorId : undefined}
          className="h-10 rounded-[4px] bg-primary px-4 text-sm font-bold text-ink transition-colors hover:bg-primary/85 disabled:cursor-wait disabled:opacity-70"
        >
          {busy && !remove.isPending ? 'Enviando…' : 'Alterar avatar'}
        </button>
        <button
          type="button"
          onClick={handleRemove}
          disabled={busy || !profile.avatarUrl}
          className="rounded-sm text-sm text-foreground transition-colors hover:text-text-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          Remover
        </button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs leading-5 text-destructive">
          {error}
        </p>
      ) : (
        <p className="text-xs leading-5 text-text-secondary">PNG, JPG ou WebP até 5 MB.</p>
      )}
    </div>
  )
}
