export interface MockUser {
  id: string
  username: string
  email: string
  displayName: string
  avatarUrl: string | null
  ensName?: string | null
  walletNickname?: string | null
  createdAt: string
  passwordHash: string
  passwordSalt: string
}

export const DEMO_USER_EMAIL = 'demo@kurio.dev'

export function createUserFixtures(): MockUser[] {
  return [
    {
      id: 'u-demo',
      username: 'colecionador',
      email: DEMO_USER_EMAIL,
      displayName: 'Colecionador Demo',
      avatarUrl: null,
      ensName: 'colecionador.eth',
      walletNickname: 'Cofre principal',
      createdAt: '2026-10-01T12:00:00.000Z',
      passwordHash: '5b64808b6cd144e4089a88bfe2aa71cd69d13d18443f7e476e9d13f754b7960c',
      passwordSalt: '6b7572696f2d64656d6f2d73616c7421',
    },
    {
      id: 'u-ana',
      username: 'ana',
      email: 'ana@kurio.dev',
      displayName: 'Ana Colecionadora',
      avatarUrl: null,
      createdAt: '2026-10-15T12:00:00.000Z',
      passwordHash: '08e928868541d9cf8261ce874f5fd2978ecffe2496baa86a5a7bd9284e4d69f3',
      passwordSalt: '616e612d6b7572696f2d73616c742121',
    },
  ]
}
