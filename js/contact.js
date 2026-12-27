import { EMAILJS_CONFIG, SITE_CONFIG, SUBJECT_LABELS } from './config.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Normalizza e valida un URL opzionale inserito dall'utente.
 * Accetta sia "www.miosito.it" sia "https://miosito.it".
 */
function normalizeOptionalUrl(rawValue) {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }

  if (/\s/.test(trimmed)) {
    return { valid: false, normalized: '' };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    const hasHttpProtocol = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    const hostnameParts = parsed.hostname.split('.');
    const hasValidDomain =
      hostnameParts.length >= 2 &&
      hostnameParts.every((part) => part.length > 0) &&
      hostnameParts[hostnameParts.length - 1].length >= 2;

    if (!hasHttpProtocol || !hasValidDomain) {
      return { valid: false, normalized: '' };
    }

    return { valid: true, normalized: parsed.href };
  } catch {
    return { valid: false, normalized: '' };
  }
}

/**
 * Gestione completa del form contatti:
 * validazione client-side, honeypot anti-spam e adapter EmailJS 4 campi.
 */
export function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const fields = {
    name: document.getElementById('name'),
    company: document.getElementById('company'),
    email: document.getElementById('email'),
    website: document.getElementById('website'),
    subject: document.getElementById('subject'),
    message: document.getElementById('message'),
    privacyConsent: document.getElementById('privacy-consent'),
    honeypot: document.getElementById('website_confirm'),
  };

  const submitBtn = document.getElementById('submit-btn');
  const statusBox = document.getElementById('form-status');
  const defaultBtnText = submitBtn ? submitBtn.textContent.trim() : 'Invia richiesta gratuita';

  let emailJsInitialized = false;
  let isSubmitting = false;

  const ensureEmailJsInit = () => {
    if (
      !emailJsInitialized &&
      window.emailjs &&
      typeof window.emailjs.init === 'function'
    ) {
      try {
        window.emailjs.init(EMAILJS_CONFIG.publicKey);
        emailJsInitialized = true;
      } catch {
        // Non bloccare il caricamento pagina se l'SDK rifiuta l'inizializzazione
      }
    }
  };

  ensureEmailJsInit();

  const setFieldError = (field, errorMessage) => {
    if (!field) return;
    const errorEl = document.getElementById(`${field.id}-error`);
    field.setAttribute('aria-invalid', 'true');
    if (errorEl) {
      errorEl.textContent = errorMessage;
    }
  };

  const clearFieldError = (field) => {
    if (!field) return;
    const errorEl = document.getElementById(`${field.id}-error`);
    field.removeAttribute('aria-invalid');
    if (errorEl) {
      errorEl.textContent = '';
    }
  };

  const clearAllErrors = () => {
    Object.values(fields).forEach((field) => {
      if (field && field !== fields.honeypot) {
        clearFieldError(field);
      }
    });
  };

  const showStatus = (type, messageText) => {
    if (!statusBox) return;
    statusBox.className = `form-status is-${type}`;
    statusBox.textContent = messageText;
    statusBox.hidden = false;
  };

  const hideStatus = () => {
    if (!statusBox) return;
    statusBox.hidden = true;
    statusBox.textContent = '';
    statusBox.className = 'form-status';
  };

  const setLoading = (isLoading) => {
    if (!submitBtn) return;
    submitBtn.disabled = isLoading;
    submitBtn.setAttribute('aria-busy', String(isLoading));
    submitBtn.textContent = isLoading ? 'Invio in corso...' : defaultBtnText;
  };

  // Pulisce gli errori mentre l'utente corregge i campi
  [
    fields.name,
    fields.company,
    fields.email,
    fields.website,
    fields.subject,
    fields.message,
    fields.privacyConsent,
  ].forEach((field) => {
    if (!field) return;
    const eventName =
      field.tagName === 'SELECT' || field.type === 'checkbox' ? 'change' : 'input';
    field.addEventListener(eventName, () => {
      if (field.getAttribute('aria-invalid') === 'true') {
        clearFieldError(field);
      }
    });
  });

  const validateForm = () => {
    clearAllErrors();
    let firstInvalidField = null;

    const markInvalid = (field, message) => {
      setFieldError(field, message);
      if (!firstInvalidField) firstInvalidField = field;
    };

    const nameValue = fields.name ? fields.name.value.trim() : '';
    const companyValue = fields.company ? fields.company.value.trim() : '';
    const emailValue = fields.email ? fields.email.value.trim() : '';
    const websiteRaw = fields.website ? fields.website.value.trim() : '';
    const subjectValue = fields.subject ? fields.subject.value.trim() : '';
    const messageValue = fields.message ? fields.message.value.trim() : '';

    if (nameValue.length < 2) {
      markInvalid(fields.name, 'Inserisci il tuo nome e cognome (almeno 2 caratteri).');
    }

    if (!EMAIL_PATTERN.test(emailValue)) {
      markInvalid(fields.email, 'Inserisci un indirizzo email valido (es. nome@azienda.it).');
    }

    const websiteCheck = normalizeOptionalUrl(websiteRaw);
    if (!websiteCheck.valid) {
      markInvalid(
        fields.website,
        'Inserisci un indirizzo web valido (es. www.tuaazienda.it) oppure lascia il campo vuoto.'
      );
    }

    if (!subjectValue) {
      markInvalid(fields.subject, 'Seleziona il tipo di richiesta o pacchetto di interesse.');
    }

    if (messageValue.length < 10) {
      markInvalid(
        fields.message,
        'Descrivi brevemente la tua esigenza (almeno 10 caratteri).'
      );
    }

    if (fields.privacyConsent && !fields.privacyConsent.checked) {
      markInvalid(
        fields.privacyConsent,
        'Conferma di aver preso visione dell\'Informativa Privacy prima di inviare la richiesta.'
      );
    }

    return {
      isValid: !firstInvalidField,
      firstInvalidField,
      data: {
        name: nameValue,
        company: companyValue,
        email: emailValue,
        website: websiteCheck.normalized,
        subjectValue,
        message: messageValue,
      },
    };
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    hideStatus();

    // Protezione anti-spam Honeypot: successo silenzioso senza chiamare EmailJS
    if (fields.honeypot && fields.honeypot.value.trim().length > 0) {
      form.reset();
      clearAllErrors();
      showStatus(
        'success',
        'Richiesta ricevuta correttamente. Ti risponderò entro 24 ore lavorative.'
      );
      return;
    }

    const validation = validateForm();
    if (!validation.isValid) {
      showStatus('error', 'Controlla i campi evidenziati in rosso prima di inviare la richiesta.');
      if (validation.firstInvalidField) {
        validation.firstInvalidField.focus();
      }
      return;
    }

    const { name, company, email, website, subjectValue, message } = validation.data;
    const subjectLabel = SUBJECT_LABELS[subjectValue] || subjectValue;

    const metaLines = [`[Richiesta]: ${subjectLabel}`];
    if (company) {
      metaLines.push(`[Azienda]: ${company}`);
    }
    if (website) {
      metaLines.push(`[Sito attuale]: ${website}`);
    }

    const formattedMessage = `${metaLines.join('\n')}\n\n${message}`;

    if (!window.emailjs || typeof window.emailjs.send !== 'function') {
      showStatus(
        'error',
        `Il servizio di invio non è momentaneamente raggiungibile. Riprova tra qualche istante oppure contattami su LinkedIn (${SITE_CONFIG.linkedinUrl}).`
      );
      return;
    }

    ensureEmailJsInit();
    isSubmitting = true;
    setLoading(true);

    try {
      await window.emailjs.send(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, {
        name,
        email,
        subject: subjectLabel,
        message: formattedMessage,
      });

      form.reset();
      clearAllErrors();
      showStatus(
        'success',
        'Richiesta inviata con successo! Ti risponderò con una valutazione chiara entro 24 ore lavorative.'
      );
    } catch {
      showStatus(
        'error',
        'Si è verificato un problema durante l\'invio. Verifica la connessione e riprova, oppure scrivimi direttamente tramite LinkedIn.'
      );
    } finally {
      isSubmitting = false;
      setLoading(false);
    }
  });
}
