import { useInmobiliaria } from '@/hooks/useInmobiliaria';
import { useRegion } from '@/hooks/useRegion';
import { NotificationsPopover } from './NotificationsPopover';

export function TopbarActions() {
  const { role } = useInmobiliaria();
  const { flag, country_code, isAuditOverride } = useRegion();
  return <><span className="z-account-label" data-shepherd="region-indicator" title={isAuditOverride ? 'Región de revisión' : 'Región de la cuenta'}>{flag} {country_code}</span><NotificationsPopover /><span className="z-badge" data-shepherd="user-profile">{role === 'superadmin' ? 'Administración' : role === 'vendedor' ? 'Ventas' : 'Equipo'}</span></>;
}
