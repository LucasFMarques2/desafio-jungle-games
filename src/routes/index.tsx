import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import {
  catalogListQueryOptions,
  featuredQueryOptions,
} from '@/features/catalog/api/catalog-queries'
import {
  catalogSearchDefaults,
  catalogSearchSchema,
  toCatalogQuery,
} from '@/features/catalog/model/catalog-search'
import { HomePage } from '@/features/catalog/pages/home-page'

export const Route = createFileRoute('/')({
  validateSearch: catalogSearchSchema,
  search: {
    middlewares: [stripSearchParams(catalogSearchDefaults)],
  },
  loaderDeps: ({ search }) => ({ query: toCatalogQuery(search) }),
  loader: ({ context: { queryClient }, deps: { query } }) => {
    void queryClient.prefetchQuery(catalogListQueryOptions(query))
    void queryClient.prefetchQuery(featuredQueryOptions())
  },
  component: HomePage,
})
