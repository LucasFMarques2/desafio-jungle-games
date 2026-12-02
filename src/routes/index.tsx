import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { catalogSearchDefaults, catalogSearchSchema } from '@/features/catalog/model/catalog-search'
import { HomePage } from '@/features/catalog/pages/home-page'

export const Route = createFileRoute('/')({
  validateSearch: catalogSearchSchema,
  search: {
    middlewares: [stripSearchParams(catalogSearchDefaults)],
  },
  component: HomePage,
})
