import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { LayoutGrid, Settings, Table, Waypoints } from '@/components/icons';
import { useAppRoute } from '@/hooks/useAppRoute';
import { useScrollFold } from '@/hooks/useScrollFold';
import { followAppLink } from '@/lib/appNavigation';

const MOBILE_NAV_ITEMS = [
  { view: 'tables', href: '/', label: 'header.nav.tables', icon: Table },
  { view: 'er', href: '/er', label: 'header.nav.er', icon: Waypoints },
  { view: 'tools', href: '/tools', label: 'header.nav.tools', icon: LayoutGrid },
  { view: 'settings', href: '/settings', label: 'header.auth.settings', icon: Settings },
] as const;

interface MobileBottomNavProps {
  isShareView?: boolean;
}

export const MobileBottomNav = memo(({ isShareView = false }: MobileBottomNavProps) => {
  const { t } = useTranslation();
  const route = useAppRoute();
  const { view } = route;
  const { folded, ref, expand } = useScrollFold();

  return (
    <nav
      ref={ref}
      aria-label={t('header.navLabel')}
      data-folded={folded ? 'true' : 'false'}
      data-testid="mobile-bottom-nav"
      className="mobile-foot-nav sm:hidden"
    >
      <div className="mobile-foot-nav__bar">
        {MOBILE_NAV_ITEMS.map(({ view: itemView, href, label, icon: Icon }) => {
          const isCurrent = !isShareView && view === itemView;
          const isFoldedPrimary = isCurrent || (isShareView && itemView === 'tables');
          const isAtTabRoot = isCurrent && (route.view !== 'tools' || route.toolId === null);

          return (
            <a
              key={itemView}
              href={href}
              aria-current={isCurrent ? 'page' : undefined}
              data-folded-primary={isFoldedPrimary ? 'true' : undefined}
              className="mobile-foot-nav__item focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

                if (folded) {
                  event.preventDefault();
                  expand();

                  return;
                }

                if (isAtTabRoot) {
                  event.preventDefault();
                  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });

                  return;
                }

                followAppLink(event, href);

                if (!isShareView) {
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }
              }}
            >
              <Icon className="mobile-foot-nav__icon" aria-hidden />
              <span className="mobile-foot-nav__label">{t(label)}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
});

MobileBottomNav.displayName = 'MobileBottomNav';
