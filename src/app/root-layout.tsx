import { Outlet } from '@tanstack/react-router'
import { Devtools } from './devtools'

export function RootLayout() {
  return (
    <>
      <Outlet />
      <Devtools />
    </>
  )
}
