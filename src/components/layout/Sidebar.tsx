import { IconHome, IconBuildingEstate, IconUsers, IconUserCheck, IconCalendar, IconFileText, IconWallet, IconTrendingUp, IconShoppingBag, IconCreditCard, IconUsersGroup, IconLifebuoy, IconSettings } from '@tabler/icons-react';
import { useInmobiliaria, type UserRole } from '@/hooks/useInmobiliaria';
import { useRegion } from '@/hooks/useRegion';
import { type NavigationGroup } from '../ui/ZonatiaUI';

const ITEMS = [
  { key:'dashboard', label:'Inicio', href:'/', icon:IconHome, roles:['superadmin','admin','vendedor'], group:'Tu trabajo' },
  { key:'cobranzas', label:'Cobranzas', href:'/cobranzas', icon:IconWallet, roles:['superadmin','admin'], group:'Tu trabajo' },
  { key:'contratos', label:'Contratos', href:'/contratos', icon:IconFileText, roles:['superadmin','admin'], group:'Tu trabajo' },
  { key:'visitas', label:'Visitas', href:'/visitas', icon:IconCalendar, roles:['superadmin','admin','vendedor'], group:'Tu trabajo' },
  { key:'propiedades', label:'Propiedades', href:'/propiedades', icon:IconBuildingEstate, roles:['superadmin','admin','vendedor'], group:'Tu cartera' },
  { key:'propietarios', label:'Propietarios', href:'/propietarios', icon:IconUserCheck, roles:['superadmin','admin'], group:'Tu cartera' },
  { key:'inquilinos', label:'Inquilinos', href:'/inquilinos', icon:IconUsers, roles:['superadmin','admin'], group:'Tu cartera' },
  { key:'proyeccion_aumentos', label:'Proyección de aumentos', href:'/cobranzas/aumentos', icon:IconTrendingUp, roles:['superadmin','admin'], group:'Tu cartera' },
  { key:'equipo', label:'Equipo', href:'/equipo', icon:IconUsersGroup, roles:['superadmin','admin'], group:'Tu cuenta' },
  { key:'marketplace', label:'Marketplace', href:'/marketplace', icon:IconShoppingBag, roles:['superadmin','admin'], group:'Tu cuenta' },
  { key:'suscripcion', label:'Suscripción', href:'/suscripcion', icon:IconCreditCard, roles:['superadmin','admin'], group:'Tu cuenta' },
  { key:'soporte', label:'Soporte', href:'/soporte', icon:IconLifebuoy, roles:['superadmin','admin','vendedor'], group:'Tu cuenta' },
  { key:'configuracion', label:'Configuración', href:'/configuracion', icon:IconSettings, roles:['superadmin'], group:'Tu cuenta' },
];
export function useAgencyNavigation(): NavigationGroup[] {
  const { hasPermission } = useInmobiliaria();
  const { t } = useRegion();
  return ['Tu trabajo','Tu cartera','Tu cuenta'].map(label => ({ label, items:ITEMS.filter(item => item.group === label && hasPermission(item.roles as UserRole[])).map(item => ({ href:item.href, label:item.key === 'dashboard' ? 'Inicio' : t(`nav_${item.key}`,item.label), icon:item.icon, tour:`nav-${item.key}`, end:item.href === '/' || item.href === '/cobranzas' })) }));
}
