import {
  memo,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  FolderArchive,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildBatchZipArchive,
  convertSingleBatchFile,
  MAX_BATCH_FILES,
  type BatchConvertedFile,
  type BatchDirection,
  type BatchOutputFormat,
} from '../utils/batchConvert';
import type { ColorThemeConfig } from '../utils/themes';

interface QueuedBatchItem {
  readonly id: string;
  readonly file: File;
  readonly status: 'ready' | 'done' | 'error';
  readonly error?: string;
}

interface BatchConvertModalProps {
  open: boolean;
  theme: ColorThemeConfig;
  onClose: () => void;
}

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const ZIP_MIME = 'application/zip';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function triggerDownload(filename: string, bytes: Uint8Array, mimeType: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const BatchConvertModal = memo(function BatchConvertModal({
  open,
  theme,
  onClose,
}: BatchConvertModalProps) {
  const [direction, setDirection] = useState<BatchDirection>('toKrutiDev');
  const [outputFormat, setOutputFormat] = useState<BatchOutputFormat>('docx');
  const [items, setItems] = useState<QueuedBatchItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [progressLabel, setProgressLabel] = useState<string | null>(null);
  const [summaryMessage, setSummaryMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isConverting) {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isConverting, onClose, open]);

  if (!open) {
    return null;
  }

  const addFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) {
      return;
    }
    setSummaryMessage(null);
    setItems((prev) => {
      const existingKeys = new Set(prev.map((item) => `${item.file.name}::${item.file.size}`));
      const next = [...prev];
      for (let i = 0; i < incoming.length; i++) {
        if (next.length >= MAX_BATCH_FILES) {
          break;
        }
        const file = incoming[i];
        const lower = file.name.toLowerCase();
        if (!lower.endsWith('.docx') && !lower.endsWith('.txt') && !lower.endsWith('.doc')) {
          continue;
        }
        const key = `${file.name}::${file.size}`;
        if (existingKeys.has(key)) {
          continue;
        }
        existingKeys.add(key);
        const isLegacyDoc = lower.endsWith('.doc');
        next.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          status: isLegacyDoc ? 'error' : 'ready',
          error: isLegacyDoc ? 'Save .doc as .docx first' : undefined,
        });
      }
      return next;
    });
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      addFiles(event.target.files);
    }
    event.target.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (event.dataTransfer.files?.length) {
      addFiles(event.dataTransfer.files);
    }
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    setSummaryMessage(null);
  };

  const handleClearList = () => {
    setItems([]);
    setSummaryMessage(null);
  };

  const handleConvertAll = async () => {
    if (items.length === 0 || isConverting) {
      return;
    }

    setIsConverting(true);
    setSummaryMessage(null);
    const converted: BatchConvertedFile[] = [];
    const updatedItems: QueuedBatchItem[] = [...items];

    for (let i = 0; i < updatedItems.length; i++) {
      const item = updatedItems[i];
      setProgressLabel(`Converting ${i + 1} / ${updatedItems.length}...`);
      // Yield to browser paint so progress updates smoothly on large batches
      await new Promise((resolve) => window.setTimeout(resolve, 0));

      try {
        const buffer = await item.file.arrayBuffer();
        const result = convertSingleBatchFile(
          { name: item.file.name, bytes: new Uint8Array(buffer) },
          { direction, outputFormat },
        );
        converted.push(result);
        updatedItems[i] = { ...item, status: 'done', error: undefined };
      } catch (error) {
        updatedItems[i] = {
          ...item,
          status: 'error',
          error: error instanceof Error ? error.message : 'Could not convert file',
        };
      }
      setItems([...updatedItems]);
    }

    if (converted.length === 1) {
      const single = converted[0];
      const mime = single.extension === 'docx' ? DOCX_MIME : 'text/plain;charset=utf-8';
      triggerDownload(single.outputName, single.data, mime);
      setSummaryMessage(`Converted 1 file and started download.`);
    } else if (converted.length > 1) {
      setProgressLabel('Creating ZIP archive...');
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const zipBytes = buildBatchZipArchive(converted);
      const zipName =
        direction === 'toKrutiDev'
          ? 'converted-krutidev-files.zip'
          : 'converted-unicode-files.zip';
      triggerDownload(zipName, zipBytes, ZIP_MIME);
      setSummaryMessage(`Converted ${converted.length} files into ${zipName}.`);
    } else {
      setSummaryMessage('No valid files could be converted.');
    }

    setProgressLabel(null);
    setIsConverting(false);
  };

  const convertibleCount = items.filter((item) => !item.file.name.toLowerCase().endsWith('.doc')).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="batch-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#0F172A]/45 dark:bg-black/65 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isConverting) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full max-w-xl max-h-[88dvh] flex flex-col rounded-xl border shadow-2xl overflow-hidden ${theme.modalBox}`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between gap-3 px-5 py-3.5 shrink-0 ${theme.drawerHeader}`}>
          <div className="flex items-center gap-2 min-w-0">
            <FolderArchive size={17} strokeWidth={2} className={theme.drawerIcon} aria-hidden="true" />
            <h2 id="batch-modal-title" className={`text-sm sm:text-base font-bold truncate ${theme.modalTitle}`}>
              Batch File Converter (.docx &amp; .txt)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isConverting}
            aria-label="Close batch converter"
            className={`inline-flex items-center justify-center w-8 h-8 rounded-md transition-colors cursor-pointer disabled:opacity-40 ${theme.drawerCloseButton}`}
          >
            <X size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Direction & Output Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Conversion Direction
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg border border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-white/5">
                <button
                  type="button"
                  disabled={isConverting}
                  onClick={() => setDirection('toKrutiDev')}
                  aria-pressed={direction === 'toKrutiDev'}
                  className={`flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    direction === 'toKrutiDev'
                      ? 'bg-white dark:bg-white/20 text-[#0F172A] dark:text-white shadow-xs'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <span>Unicode</span>
                  <ArrowRight size={12} aria-hidden="true" />
                  <span>Kruti</span>
                </button>
                <button
                  type="button"
                  disabled={isConverting}
                  onClick={() => setDirection('toUnicode')}
                  aria-pressed={direction === 'toUnicode'}
                  className={`flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    direction === 'toUnicode'
                      ? 'bg-white dark:bg-white/20 text-[#0F172A] dark:text-white shadow-xs'
                      : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <span>Kruti</span>
                  <ArrowRight size={12} aria-hidden="true" />
                  <span>Unicode</span>
                </button>
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Output Format
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-[#CBD5E1] dark:border-white/15 bg-[#F8FAFC] dark:bg-white/5">
                {(
                  [
                    { id: 'docx', label: '.docx' },
                    { id: 'txt', label: '.txt' },
                    { id: 'same', label: 'Same' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={isConverting}
                    onClick={() => setOutputFormat(option.id)}
                    aria-pressed={outputFormat === option.id}
                    className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      outputFormat === option.id
                        ? 'bg-white dark:bg-white/20 text-[#0F172A] dark:text-white shadow-xs'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Multi-file Dropzone */}
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !isConverting && fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if ((event.key === 'Enter' || event.key === ' ') && !isConverting) {
                event.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#1E3A8A]/20'
                : 'border-[#CBD5E1] dark:border-white/20 hover:border-[#94A3B8] dark:hover:border-white/35 bg-[#F8FAFC]/70 dark:bg-white/[0.03]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".docx,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
              onChange={handleInputChange}
              className="hidden"
            />
            <Upload
              size={22}
              strokeWidth={1.9}
              className="mx-auto mb-2 text-[#64748B] dark:text-[#94A3B8]"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Drop multiple .docx or .txt files here, or click to browse
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-1">
              Up to {MAX_BATCH_FILES} files · Preserves Kruti Dev 010 &amp; English fonts in Word files
            </p>
          </div>

          {/* Queued Files List */}
          {items.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                  Queued files ({items.length})
                </span>
                <button
                  type="button"
                  disabled={isConverting}
                  onClick={handleClearList}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#B91C1C] dark:text-[#94A3B8] dark:hover:text-[#F87171] cursor-pointer disabled:opacity-40"
                >
                  <Trash2 size={12} aria-hidden="true" />
                  Clear list
                </button>
              </div>

              <ul className="max-h-52 overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-white/10 rounded-lg border border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-black/20">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2.5 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText
                        size={14}
                        className="shrink-0 text-[#64748B] dark:text-[#94A3B8]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {formatFileSize(item.file.size)}
                          {item.error ? (
                            <span className="ml-2 text-[#B91C1C] dark:text-[#F87171]">
                              · {item.error}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'done' && (
                        <CheckCircle2
                          size={15}
                          className="text-[#15803D] dark:text-[#4ADE80]"
                          aria-label="Converted"
                        />
                      )}
                      {item.status === 'error' && (
                        <AlertCircle
                          size={15}
                          className="text-[#B91C1C] dark:text-[#F87171]"
                          aria-label="Error"
                        />
                      )}
                      <button
                        type="button"
                        disabled={isConverting}
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove ${item.file.name}`}
                        className="p-1 rounded text-[#64748B] hover:text-[#B91C1C] dark:text-[#94A3B8] dark:hover:text-[#F87171] cursor-pointer disabled:opacity-40"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summaryMessage && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[#15803D] dark:text-[#4ADE80]"
            >
              {summaryMessage}
            </p>
          )}
        </div>

        {/* Footer */}
        <div
          className={`flex items-center justify-between gap-3 px-5 py-3 border-t shrink-0 ${theme.drawerFooter}`}
        >
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            {progressLabel ?? '100% offline in your browser'}
          </span>
          <button
            type="button"
            disabled={convertibleCount === 0 || isConverting}
            onClick={() => void handleConvertAll()}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-45 disabled:pointer-events-none ${theme.modalButton}`}
          >
            <Download size={14} strokeWidth={2} aria-hidden="true" />
            <span>
              {isConverting
                ? 'Converting...'
                : convertibleCount > 1
                  ? `Convert & Download ZIP (${convertibleCount})`
                  : 'Convert & Download'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
});
