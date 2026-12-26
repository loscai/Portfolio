/**
 * Configurazione centralizzata della Landing Page B2B PMI.
 * Mantiene la compatibilità con le credenziali EmailJS esistenti.
 */

export const EMAILJS_CONFIG = Object.freeze({
  publicKey: 'YROtHd2k8uJH8fbal',
  serviceId: 'service_vq637io',
  templateId: 'template_wdxv4lh',
});

export const SUBJECT_LABELS = Object.freeze({
  analisi: 'Analisi gratuita del sito attuale',
  vetrina: 'Sito Vetrina Pro (da € 1.200)',
  business: 'Sito Aziendale Business (da € 2.200)',
  custom3d: 'Esperienza Custom & Web 3D (da € 3.500)',
  care: 'Piani di Manutenzione Care (Base / Pro)',
  agenzia: 'Collaborazione per Agenzia / White-label',
  altro: 'Altra richiesta',
});

export const SITE_CONFIG = Object.freeze({
  desktopBreakpointPx: 960,
  linkedinUrl: 'https://www.linkedin.com/in/christian-colombo-783b6a262/',
  githubUrl: 'https://github.com/loscai',
  // TODO Go-Live dominio: aggiungere email su dominio (es. ciao@christiancolombo.dev)
  // TODO Go-Live Laboratorio 3D: aggiungere URL dedicato https://3d.christiancolombo.dev
});
