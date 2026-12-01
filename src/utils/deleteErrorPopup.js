import toast from 'react-hot-toast';

/**
 * Displays a centered alert popup when deletion is blocked due to references (HTTP 409),
 * falling back to an error toast for unexpected failures.
 */
export async function handleDeleteError(
  confirm,
  err,
  fallbackMessage = 'Failed to delete record'
) {
  const status = err?.response?.status;
  const message = err?.response?.data?.message || fallbackMessage;

  if (status === 409 && typeof confirm === 'function') {
    await confirm({
      title: 'Cannot Delete Record',
      message,
      confirmText: 'OK',
      hideCancel: true,
      type: 'warning',
    });
    return;
  }

  toast.error(message);
}
