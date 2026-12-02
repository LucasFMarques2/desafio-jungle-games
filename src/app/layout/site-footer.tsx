import { Link } from '@tanstack/react-router'
import { ComingSoon } from '@/shared/components/coming-soon'
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  TwitterIcon,
  YoutubeIcon,
} from '@/shared/icons/icons'
import { FooterNewsletter } from './footer-newsletter'

const highlights = [
  {
    letter: 'W',
    title: 'Segurança da carteira',
    text: 'Proteja sua carteira e colecione arte digital verificada com confiança.',
  },
  {
    letter: 'C',
    title: 'Criadores em destaque',
    text: 'Conheça artistas, estúdios e comunidades que moldam a cultura digital na rede.',
  },
  {
    letter: 'D',
    title: 'Alertas de lançamentos',
    text: 'Receba calendários de cunhagem, novidades de listas de acesso e análises do mercado.',
  },
]

const linkColumns = [
  {
    title: 'Central de ajuda',
    items: [
      'Central de ajuda',
      'Como comprar NFTs',
      'Carteira e segurança',
      'Política do mercado',
      'Denunciar item',
    ],
  },
  {
    title: 'Coleções',
    items: ['Arte digital', 'Fotografia', 'Música', 'Arte 3D', 'Utilidade'],
  },
]

const socials = [
  { label: 'Facebook', Icon: FacebookIcon },
  { label: 'Instagram', Icon: InstagramIcon },
  { label: 'Twitter', Icon: TwitterIcon },
  { label: 'LinkedIn', Icon: LinkedinIcon },
  { label: 'YouTube', Icon: YoutubeIcon },
]

const listItemClass = 'text-sm leading-[30px] text-foreground'

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-24 w-full max-w-[1200px]">
      {/* Destaques + newsletter */}
      <div className="bg-surface-card p-6 md:p-8">
        <div className="grid gap-8 md:grid-cols-2 lg:flex lg:items-stretch lg:justify-between lg:gap-0 lg:divide-x lg:divide-primary">
          {highlights.map((item) => (
            <div key={item.title} className="flex flex-col gap-3 lg:flex-1 lg:px-4">
              <span
                aria-hidden="true"
                className="grid size-[74px] place-items-center rounded-full bg-primary text-2xl font-bold text-ink"
              >
                {item.letter}
              </span>
              <h2 className="text-[17px] leading-5 font-bold text-foreground">{item.title}</h2>
              <p className="max-w-[204px] text-sm leading-[22px] text-text-secondary">
                {item.text}
              </p>
            </div>
          ))}
          <div className="lg:w-[357px] lg:shrink-0 lg:px-4">
            <FooterNewsletter />
          </div>
        </div>
      </div>

      {/* Faixa da marca e contato */}
      <div className="grid gap-4 bg-surface-dark px-6 py-6 text-sm leading-[22px] text-foreground md:grid-cols-2 md:px-8 lg:flex lg:items-center lg:gap-[92px] lg:py-[33px]">
        <p className="font-bold tracking-[1.4px] lg:flex-1">KURIO</p>
        <p className="lg:flex-1 lg:whitespace-nowrap">
          Feito para colecionadores,
          <br />
          criadores e cultura
        </p>
        <a
          href="mailto:contato@email.com"
          className="w-fit rounded-sm underline-offset-4 hover:underline lg:flex-1"
        >
          contato@email.com
        </a>
        <a
          href="tel:+551140028922"
          className="w-fit rounded-sm underline-offset-4 hover:underline lg:w-[228px]"
        >
          +55 11 4002 8922
        </a>
      </div>

      {/* Colunas de links */}
      <div className="bg-surface-card p-6 md:p-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:flex lg:gap-[124px]">
          <nav aria-labelledby="footer-perfil" className="flex flex-col gap-2 lg:flex-1">
            <h2 id="footer-perfil" className="text-lg leading-5 font-bold text-foreground">
              Meu perfil
            </h2>
            <ul>
              <li>
                <Link to="/perfil" className={`${listItemClass} rounded-sm hover:text-text-accent`}>
                  Meu perfil
                </Link>
              </li>
              {['Minha coleção', 'Atividade', 'Estúdio do criador', 'Lista de interesse'].map(
                (item) => (
                  <li key={item}>
                    <ComingSoon label={item} className={listItemClass}>
                      {item}
                    </ComingSoon>
                  </li>
                ),
              )}
            </ul>
          </nav>

          {linkColumns.map((column) => (
            <nav
              key={column.title}
              aria-label={column.title}
              className="flex flex-col gap-2 lg:flex-1"
            >
              <h2 className="text-lg leading-5 font-bold text-foreground">{column.title}</h2>
              <ul>
                {column.items.map((item) => (
                  <li key={item}>
                    <ComingSoon label={item} className={listItemClass}>
                      {item}
                    </ComingSoon>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="flex flex-col gap-8 lg:w-[228px] lg:shrink-0">
            <div className="flex flex-col gap-5">
              <h2 className="text-lg leading-5 font-bold text-foreground">Redes sociais</h2>
              <ul className="flex items-center gap-2.5">
                {socials.map(({ label, Icon }) => (
                  <li key={label}>
                    <ComingSoon label={label} className="block text-primary">
                      <Icon />
                    </ComingSoon>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <h2 className="text-lg leading-5 font-bold text-foreground">Carteiras compatíveis</h2>
              <p className="flex h-[26px] items-center justify-center rounded-[6px] border border-border-soft bg-surface-dark px-2 text-3xs font-bold tracking-[0.1px] whitespace-pre text-text-accent">
                {'METAMASK  •  WALLETCONNECT  •  COINBASE'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="py-1.5 text-center text-sm leading-[30px] text-foreground">
        © 2026 Kurio. Propriedade digital para todos.
      </p>
    </footer>
  )
}
