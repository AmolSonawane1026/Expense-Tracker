import Swal from 'sweetalert2';

function getThemeColors() {
  const isDark =
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark');

  return {
    isDark,
    background: isDark ? '#121417' : '#ffffff',
    color: isDark ? '#f4f4f5' : '#18181b',
    iconColor: isDark ? '#e4e4e7' : '#18181b',
  };
}

function getBaseClasses(isDanger = false) {
  return {
    popup:
      '!rounded-xl !border !border-neutral-200 dark:!border-[#262A33] !shadow-2xl !p-5 !max-w-md',
    title:
      '!text-base !font-semibold !text-neutral-900 dark:!text-neutral-100 !pt-2 !px-2',
    htmlContainer:
      '!text-xs !text-neutral-500 dark:!text-neutral-400 !mt-1.5 !px-2 !leading-relaxed',
    actions: '!mt-5 !gap-2.5',
    confirmButton: isDanger
      ? 'h-9 px-4 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white cursor-pointer focus:outline-none'
      : 'h-9 px-4 text-xs font-semibold rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:hover:bg-neutral-200 dark:text-neutral-950 cursor-pointer focus:outline-none',
    cancelButton:
      'h-9 px-4 text-xs font-medium rounded-lg border border-neutral-200 dark:border-[#262A33] bg-white dark:bg-[#181B20] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-[#1E222A] cursor-pointer focus:outline-none',
  };
}

export async function confirmAction({
  title,
  text,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDanger = false,
}: {
  title: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  isDanger?: boolean;
}): Promise<boolean> {
  const theme = getThemeColors();

  const result = await Swal.fire({
    title,
    text,
    icon: isDanger ? 'warning' : 'question',
    iconColor: isDanger ? '#e11d48' : theme.iconColor,
    background: theme.background,
    color: theme.color,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    focusCancel: true,
    buttonsStyling: false,
    animation: false,
    showClass: { popup: '' },
    hideClass: { popup: '' },
    customClass: getBaseClasses(isDanger),
  });

  return Boolean(result.isConfirmed);
}

export async function showErrorAlert(title: string, text?: string): Promise<void> {
  const theme = getThemeColors();

  await Swal.fire({
    title,
    text,
    icon: 'error',
    iconColor: '#e11d48',
    background: theme.background,
    color: theme.color,
    confirmButtonText: 'OK',
    buttonsStyling: false,
    animation: false,
    showClass: { popup: '' },
    hideClass: { popup: '' },
    customClass: getBaseClasses(false),
  });
}

export async function showInfoAlert(title: string, text?: string): Promise<void> {
  const theme = getThemeColors();

  await Swal.fire({
    title,
    text,
    icon: 'info',
    iconColor: theme.iconColor,
    background: theme.background,
    color: theme.color,
    confirmButtonText: 'OK',
    buttonsStyling: false,
    animation: false,
    showClass: { popup: '' },
    hideClass: { popup: '' },
    customClass: getBaseClasses(false),
  });
}

