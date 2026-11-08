import { useEffect } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import { IconRotateClockwise } from '@tabler/icons-react';
import { useAgencyNavigation } from './Sidebar';
import { TopbarActions } from './Topbar';
import { Workspace } from '../ui/ZonatiaUI';
import { LogoUploadModal } from './LogoUploadModal';
import { useInmobiliaria } from '@/hooks/useInmobiliaria';
import { useRegion } from '@/hooks/useRegion';
import { useActiveAddons } from '@/hooks/useActiveAddons';
import { useShepherd } from '@/providers/ShepherdProvider';
import { BASE_URL } from '@/services/eden';

export function AdminLayout({ children }: { children?: React.ReactNode }) {
  const { nombre, country_code, suscripcion, logo_url } = useInmobiliaria();
  const { setAuditRegion } = useRegion();
  const { hasAddon } = useActiveAddons();
  const { signOut } = useClerk();
  const { resetTour } = useShepherd();
  const navigate = useNavigate();
  const groups = useAgencyNavigation();
  useEffect(() => { if (country_code) { localStorage.setItem('zonatia_audit_region', country_code); setAuditRegion(country_code); } }, [country_code, setAuditRegion]);
  const logo = hasAddon('Logo Personalizado en Panel') && logo_url ? (logo_url.startsWith('http') ? logo_url : `${BASE_URL}${logo_url.startsWith('/public') ? logo_url : `/public${logo_url.startsWith('/') ? '' : '/'}${logo_url}`}`) : null;
  return <Workspace title="Inmobiliaria" home="/" account={nombre} logo={logo} groups={groups} actions={<TopbarActions />} onSignOut={() => signOut({ redirectUrl:window.location.origin })} footer={<button className="z-signout" type="button" onClick={() => { resetTour(); navigate('/'); }}><IconRotateClockwise size={18} />Revisar guía de uso</button>}>
    <LogoUploadModal />
    {suscripcion?.status === 'gracia' && <div className="z-callout" role="status"><div><h2>Tu suscripción está en período de gracia</h2><p>Revisá el vencimiento y las condiciones para mantener el acceso.</p><Link className="btn btn-outline-secondary" to="/suscripcion">Revisar suscripción</Link></div></div>}
    {children || <Outlet />}
  </Workspace>;
}
