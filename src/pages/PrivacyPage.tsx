import { Box, Link, Typography } from '@mui/material';
import ucoLogo from '../assets/uco-logo.svg';
import { brand } from '../theme/brand';

const CONTACT = 'ucomap.admin@gmail.com';

const sections: { title: string; body: React.ReactNode }[] = [
  {
    title: 'Responsable',
    body: <>UCO Map es un proyecto de la Universidad Católica de Oriente para orientarse en el campus.</>,
  },
  {
    title: 'Información que tratamos',
    body: (
      <>
        Datos técnicos y de uso necesarios para que el servicio funcione y para elaborar estadísticas generales. Los
        administradores, además, registran su correo electrónico para ingresar al panel.
      </>
    ),
  },
  {
    title: 'Servicios de Google',
    body: (
      <>
        Usamos servicios de Google solo para enviar correos del servicio, como la recuperación de contraseña. No
        accedemos al contenido de ningún buzón. El uso de esta información cumple la{' '}
        <Link href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener">
          Política de datos de usuario de los servicios de API de Google
        </Link>
        , incluidos los requisitos de uso limitado.
      </>
    ),
  },
  {
    title: 'Uso y protección',
    body: (
      <>
        La información se usa únicamente para prestar y mejorar el servicio. No se vende ni se comparte con terceros
        con fines comerciales, y se protege con medidas de seguridad razonables.
      </>
    ),
  },
  {
    title: 'Tus derechos',
    body: (
      <>
        Conforme a la Ley 1581 de 2012 puedes conocer, actualizar, rectificar o pedir la eliminación de tus datos
        escribiendo a <Link href={`mailto:${CONTACT}`}>{CONTACT}</Link>.
      </>
    ),
  },
];

/** Política de privacidad pública (la enlaza la pantalla de consentimiento de Google del proyecto). */
export default function PrivacyPage() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: brand.bg, py: { xs: 4, md: 6 }, px: 2 }}>
      <Box component="main" sx={{ maxWidth: 760, mx: 'auto', bgcolor: '#fff', borderRadius: 3, p: { xs: 3, md: 5 }, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <Box component="img" src={ucoLogo} alt="Universidad Católica de Oriente" sx={{ height: 48, mb: 3 }} />
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700, fontSize: '1.75rem' }}>
          Política de privacidad de UCO Map
        </Typography>
        <Box sx={{ width: 40, height: 4, bgcolor: brand.yellow, borderRadius: 1, mt: 1.5, mb: 1 }} />
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
          Última actualización: 30 de noviembre de 2026
        </Typography>
        {sections.map(s => (
          <Box component="section" key={s.title} sx={{ mb: 3 }}>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 700, fontSize: '1.05rem', mb: 1 }}>
              {s.title}
            </Typography>
            <Typography component="div" variant="body2" sx={{ color: brand.text2, lineHeight: 1.7 }}>
              {s.body}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
