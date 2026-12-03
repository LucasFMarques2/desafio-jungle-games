import { createFileRoute, redirect } from '@tanstack/react-router'
import { catalogSearchDefaults } from '@/features/catalog/model/catalog-search'

export const Route = createFileRoute('/cadastro')({
  beforeLoad: ({ search }) => {
    throw redirect({
      to: '/',
      search: { ...catalogSearchDefaults, conta: 'cadastro', voltar: search.voltar },
      replace: true,
    })
  },
})
