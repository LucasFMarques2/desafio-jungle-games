interface PagePlaceholderProps {
  title: string
  stage: string
}

/** Conteúdo provisório das telas que ainda serão construídas. */
export function PagePlaceholder({ title, stage }: PagePlaceholderProps) {
  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-[1200px] flex-col justify-center gap-2 px-6 py-16">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-muted-foreground">Tela em construção ({stage}).</p>
    </section>
  )
}
