import { ClerkProvider as ClerkReactProvider } from '@clerk/clerk-react';
import type { ReactNode } from 'react';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!PUBLISHABLE_KEY) {
  console.warn(
    '[MyProp Auth] VITE_CLERK_PUBLISHABLE_KEY no está configurada. ' +
    'La autenticación no funcionará correctamente.'
  );
}

interface ClerkProviderProps {
  children: ReactNode;
}

/**
 * ClerkProvider — Wrapper de autenticación para el Panel Administrativo.
 * 
 * Cada usuario autenticado tiene en su publicMetadata:
 * - inmobiliaria_id: string — El Master Filter para aislar datos por tenant.
 * - role: 'superadmin' | 'admin' | 'vendedor' — Jerarquías RBAC.
 */
export function ClerkProvider({ children }: ClerkProviderProps) {
  return (
    <ClerkReactProvider 
      publishableKey={PUBLISHABLE_KEY || ''}
      signInUrl="/login"
      signUpUrl="/registro"
      afterSignOutUrl="/login"
      appearance={{
        layout: {
          socialButtonsPlacement: "bottom",
          socialButtonsVariant: "auto",
        },
        variables: {
          colorPrimary: "#287e53", // renta-500
          colorBackground: "transparent",
          colorText: "#28342c", // renta-900
          colorPrimaryForeground: "#ffffff",
          colorInputBackground: "#f5f8f8", // renta-50
          colorInputText: "#28342c", // renta-900
          colorSuccess: "#246b47", // renta-600
          colorDanger: "#ef4444",
          borderRadius: "1rem", // rounded-2xl
          fontFamily: "'Inter', sans-serif"
        },
        elements: {
          card: "luxury-glass rounded-2xl",
          headerTitle: "font-playfair font-bold text-[#252a27]", // renta-950
          headerSubtitle: "text-[#246b47]", // renta-600
          formButtonPrimary: "transition-all duration-200 hover:bg-[#254949] shadow-md", // hover:renta-800
          footerActionLink: "text-[#68b188] hover:text-[#246b47] font-medium" // renta-400 -> renta-600
        }
      }}
    >
      {children}
    </ClerkReactProvider>
  );
}
