export type ToastSeverity = 'success' | 'error' | 'info' | 'warning';

interface ToastDetail {
  message: string;
  severity: ToastSeverity;
}

const TOAST_EVENT_NAME = 'arogya:toast';

export function useToast() {
  const showToast = (message: string, severity: ToastSeverity = 'info') => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent<ToastDetail>(TOAST_EVENT_NAME, {
          detail: { message, severity },
        })
      );
    }

    const logger =
      severity === 'error'
        ? console.error
        : severity === 'warning'
          ? console.warn
          : console.log;

    logger(`[${severity}] ${message}`);
  };

  return { showToast };
}
