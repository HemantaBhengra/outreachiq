import { useContext } from 'react';
import { ToastContext } from '../context/toastContextValue';
import type { ToastContextValue } from '../context/toastContextValue';

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
