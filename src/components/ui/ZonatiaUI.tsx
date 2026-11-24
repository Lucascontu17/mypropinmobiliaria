import { useEffect, useId, useRef, useState, type ReactNode, type ElementType } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { IconMenu2, IconX, IconChevronDown, IconBuildingEstate, IconLoader2, IconAlertCircle, IconInbox, IconLogout } from '@tabler/icons-react';

export interface NavigationItem { href: string; label: string; icon: ElementType; tour?: string; end?: boolean; }
export interface NavigationGroup { label: string; items: NavigationItem[]; }

function MenuSection({ group, home }: { group: NavigationGroup; home: string }) {
  const [expanded, setExpanded] = useState(true);
  const listId = useId();
  const location = useLocation();
  const containsCurrent = group.items.some(item =>
    location.pathname === item.href || (!(item.end ?? item.href === home) && location.pathname.startsWith(item.href + '/'))
  );
  useEffect(() => {
    if (containsCurrent) setExpanded(true);
  }, [location.pathname, containsCurrent]);

  return (
    <div className="z-nav-group">
      <button type="button" className="z-nav-group-toggle" aria-expanded={expanded}
        aria-controls={listId} onClick={() => setExpanded(!expanded)}>
        {group.label}<IconChevronDown size={15} aria-hidden="true" />
      </button>
      <div id={listId} hidden={!expanded}>
        {group.items.map(({ href, label, icon: Icon, tour, end }) => (
          <NavLink className="z-nav-link" data-shepherd={tour} to={href} key={href} end={end ?? href === home}>
            <Icon size={18} stroke={1.7} aria-hidden="true" /><span>{label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}

/** Presentational shell. Callers filter destinations using their existing role checks. */
export function Workspace({ title, account, home, groups, children, actions, footer, logo, onSignOut }: {
  title: string; account?: string; home: string; groups: NavigationGroup[]; children: ReactNode;
  actions?: ReactNode; footer?: ReactNode; logo?: string | null; onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const trigger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const previousPath = useRef(location.pathname);
  const restoreFocus = useRef<'trigger' | 'content' | null>(null);
  const close = () => { restoreFocus.current='trigger'; setOpen(false); };
  useEffect(() => {
    if(open || !restoreFocus.current) return;
    // The body must stop being inert before a descendant can receive focus.
    const target=restoreFocus.current;
    restoreFocus.current=null;
    if(target === 'content') document.getElementById('workspace-content')?.focus();
    else trigger.current?.focus();
  },[open]);
  useEffect(() => {
    if (previousPath.current !== location.pathname) {
      if(open) { restoreFocus.current='content'; setOpen(false); }
      else document.getElementById('workspace-content')?.focus();
      previousPath.current = location.pathname;
    }
  }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    drawer.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key !== 'Tab') return;
      const stops = Array.from(drawer.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),select,input,[tabindex="0"]') || []).filter(el => el.getClientRects().length);
      const first = stops[0], last = stops[stops.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const resize = () => { if (window.innerWidth > 900) setOpen(false); };
    window.addEventListener('keydown', keydown);
    window.addEventListener('resize', resize);
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', keydown); window.removeEventListener('resize', resize); };
  }, [open]);
  const current = groups.flatMap(group => group.items).sort((a,b) => b.href.length-a.href.length).find(item => item.end ? location.pathname === item.href : location.pathname === item.href || location.pathname.startsWith(item.href + '/'));
  return <div className="z-workspace page">
    <a className="z-skip" href="#workspace-content">Ir al contenido</a>
    {open && <div className="z-nav-shade" onClick={close} aria-hidden="true" />}
    <aside ref={drawer} id="workspace-navigation" className={`z-sidebar ${open ? 'is-open' : ''}`} role={open ? 'dialog' : undefined} aria-modal={open || undefined} aria-label={`Navegación de ${title}`}>
      <div className="z-brand-row"><Link className="z-brand" to={home}>{logo ? <img src={logo} alt="" /> : <span className="z-brand-mark" aria-hidden="true"><IconBuildingEstate size={24} stroke={1.5} /></span>}<span>Zonatia<small>{title}</small></span></Link><button className="btn z-icon-button z-mobile-only" type="button" onClick={close} aria-label="Cerrar menú"><IconX size={21} /></button></div>
      {account && <div className="z-workspace-account"><span className="z-account-dot" />{account}</div>}
      <nav className="z-navigation" aria-label="Secciones">
        {groups.filter(group => group.items.length > 0).map(group => (
          <MenuSection key={group.label} group={group} home={home} />
        ))}
      </nav>
      <div className="z-nav-footer">{footer}<button className="z-signout" type="button" onClick={onSignOut}><IconLogout size={19} aria-hidden="true" />Cerrar sesión</button></div>
    </aside>
    <div className="z-workspace-body" inert={open ? true : undefined}>
      <header className="z-topbar"><div className="z-topbar-context"><button ref={trigger} className="btn z-icon-button z-mobile-only" type="button" onClick={() => setOpen(true)} aria-label="Abrir menú" aria-expanded={open} aria-controls="workspace-navigation"><IconMenu2 size={22} /></button><span>{title}</span><span className="z-breadcrumb-divider" aria-hidden="true">/</span><strong>{current?.label || 'Inicio'}</strong></div><div className="z-topbar-actions">{actions}</div></header>
      <main id="workspace-content" tabIndex={-1} className="z-content"><div className="z-content-inner">{children}</div></main>
      <footer className="z-footer"><span>Zonatia</span><span>{title}</span></footer>
    </div>
  </div>;
}

/** Focus containment for React-controlled dialogs; restore the trigger on dismissal. */
export function useDialogFocus(onClose: () => void, busy = false) {
  const dialog = useRef<HTMLDivElement>(null);
  const options = useRef({onClose,busy});
  options.current = {onClose,busy};
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow='hidden';
    dialog.current?.querySelector<HTMLElement>('input,button')?.focus();
    const keydown = (event:KeyboardEvent) => {
      if(event.key === 'Escape' && !options.current.busy) { event.preventDefault(); options.current.onClose(); }
      if(event.key !== 'Tab') return;
      const elements=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]') || []).filter(el=>el.getClientRects().length);
      const first=elements[0],last=elements[elements.length-1];
      if(event.shiftKey && document.activeElement === first) {event.preventDefault();last?.focus();}
      else if(!event.shiftKey && document.activeElement === last) {event.preventDefault();first?.focus();}
    };
    document.addEventListener('keydown',keydown);
    return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',keydown);previous?.focus();};
  },[]);
  return dialog;
}

export function PageHeading({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return <header className="z-page-heading page-header"><div>{eyebrow && <p className="z-eyebrow">{eyebrow}</p>}<h1 className="page-title">{title}</h1>{description && <p className="z-description">{description}</p>}</div>{actions && <div className="z-heading-actions">{actions}</div>}</header>;
}
export function Metric({ label, value, detail, icon: Icon }: { label: string; value: ReactNode; detail?: ReactNode; icon?: ElementType }) {
  return <article className="card z-metric"><div className="card-body"><div className="z-metric-top"><span>{label}</span>{Icon && <Icon size={21} stroke={1.5} aria-hidden="true" />}</div><strong>{value}</strong>{detail && <p>{detail}</p>}</div></article>;
}
/** Loading, failure and absence are explicit states; retry never clears the caller's form. */
export function ViewState({ kind = 'empty', title, children, action }: { kind?: 'empty' | 'error' | 'loading'; title: string; children?: ReactNode; action?: ReactNode }) {
  const Icon = kind === 'loading' ? IconLoader2 : kind === 'error' ? IconAlertCircle : IconInbox;
  return <div className={`card z-view-state z-view-${kind}`} role={kind === 'error' ? 'alert' : 'status'} aria-busy={kind === 'loading'}><div className="card-body"><Icon size={28} stroke={1.5} className={kind === 'loading' ? 'z-spin' : ''} aria-hidden="true" /><h2>{title}</h2>{children && <p>{children}</p>}{action}</div></div>;
}
