import React, { useEffect, useState } from 'react';
import { Check, Loader2, AlertCircle, Cloud } from 'lucide-react';
import { useWorkspace } from '../../contexts/WorkspaceProvider';
import { motion, AnimatePresence } from 'framer-motion';

export const SaveStatusIndicator: React.FC = () => {
  const { saveStatus, fileSystemEnabled } = useWorkspace();
  const [showIndicator, setShowIndicator] = useState(false);

  // Show indicator when saving or just saved
  useEffect(() => {
    if (saveStatus === 'saving' || saveStatus === 'saved') {
      setShowIndicator(true);
    }

    // Hide "saved" indicator after 2 seconds
    if (saveStatus === 'saved') {
      const timer = setTimeout(() => {
        setShowIndicator(false);
      }, 2000);
      return () => clearTimeout(timer);
    }

    // Hide error indicator after 5 seconds
    if (saveStatus === 'error') {
      setShowIndicator(true);
      const timer = setTimeout(() => {
        setShowIndicator(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [saveStatus]);

  // Don't show if file system is not enabled (browser mode)
  if (!fileSystemEnabled) {
    return null;
  }

  const getStatusConfig = () => {
    switch (saveStatus) {
      case 'saving':
        return {
          icon: Loader2,
          text: 'Guardando...',
          color: 'text-blue-600 dark:text-blue-400',
          bgColor: 'bg-blue-100 dark:bg-blue-900',
          animate: true,
        };
      case 'saved':
        return {
          icon: Check,
          text: 'Guardado',
          color: 'text-green-600 dark:text-green-400',
          bgColor: 'bg-green-100 dark:bg-green-900',
          animate: false,
        };
      case 'error':
        return {
          icon: AlertCircle,
          text: 'Error al guardar',
          color: 'text-red-600 dark:text-red-400',
          bgColor: 'bg-red-100 dark:bg-red-900',
          animate: false,
        };
      default:
        return {
          icon: Cloud,
          text: '',
          color: 'text-gray-600 dark:text-gray-400',
          bgColor: 'bg-gray-100 dark:bg-gray-800',
          animate: false,
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <AnimatePresence>
      {showIndicator && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="fixed top-4 right-4 z-50"
        >
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg border ${config.bgColor} ${config.color}`}
          >
            <Icon
              className={`w-4 h-4 ${config.animate ? 'animate-spin' : ''}`}
            />
            <span className="text-sm font-medium">{config.text}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
