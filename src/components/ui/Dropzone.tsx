import { useCallback, useState, type DragEvent, type ReactNode } from 'react';

interface DropzoneProps {
  onFiles: (files: File[]) => void;
  accept?: string;
  children?: ReactNode;
  className?: string;
}

export default function Dropzone({ onFiles, accept, children, className = '' }: DropzoneProps) {
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) onFiles(files);
    },
    [onFiles],
  );

  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-150 ${
        dragOver ? 'border-primary-400 bg-primary-50 scale-[1.01]' : 'border-surface-300 hover:border-surface-400 bg-surface-50'
      } ${className}`}
    >
      <input type="file" className="hidden" accept={accept} onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        if (files.length > 0) onFiles(files);
      }} />
      {children ?? (
        <div>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto text-surface-400 mb-2">
            <path d="M12 16V4m0 0L8 8m4-4l4 4M4 20h16" />
          </svg>
          <p className="text-sm text-surface-600 font-medium">Drop files here or click to browse</p>
        </div>
      )}
    </label>
  );
}
