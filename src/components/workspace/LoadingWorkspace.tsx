import React from 'react';

interface LoadingWorkspaceProps {
  progress?: number;
  message?: string;
  total?: number;
  current?: number;
}

export const LoadingWorkspace: React.FC<LoadingWorkspaceProps> = ({
  progress = 0,
  message = 'Cargando workspace...',
  total,
  current,
}) => {
  console.log('[LoadingWorkspace] Rendering...', { progress, message });
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background">
      <div className="w-full max-w-md space-y-6 px-4">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-surface rounded-full"></div>
            <div
              className="absolute top-0 left-0 w-16 h-16 border-4 border-accent rounded-full animate-spin"
              style={{
                borderTopColor: 'transparent',
                borderRightColor: 'transparent',
              }}
            ></div>
          </div>
        </div>

        {/* Title */}
        <div className="text-center">
          <h2 className="text-xl font-semibold text-text-primary mb-2">
            {message}
          </h2>
          {(total !== undefined && current !== undefined) && (
            <p className="text-sm text-text-secondary">
              {current} de {total}
            </p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="w-full">
          <div className="w-full h-2 bg-surface rounded-full overflow-hidden border border-border">
            <div
              className="h-full bg-accent transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <p className="text-xs text-text-secondary mt-2 text-center">
            {progress.toFixed(0)}%
          </p>
        </div>

        {/* Skeleton cards */}
        <div className="space-y-3 mt-8">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 bg-surface border border-border rounded-lg animate-pulse"
            ></div>
          ))}
        </div>
      </div>
    </div>
  );
};
