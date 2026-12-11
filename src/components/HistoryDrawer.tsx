import { memo } from 'react';
import { BookmarkPlus, Clock, Trash2, X } from 'lucide-react';
import {
  formatDraftPreview,
  formatDraftTimestamp,
  type SavedDraft,
} from '../utils/savedDrafts';
import type { ColorThemeConfig } from '../utils/themes';

interface HistoryDrawerProps {
  open: boolean;
  drafts: SavedDraft[];
  canSaveCurrent: boolean;
  theme: ColorThemeConfig;
  onClose: () => void;
  onSaveCurrent: () => void;
  onRestore: (draft: SavedDraft) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryDrawer = memo(function HistoryDrawer({
  open,
  drafts,
  canSaveCurrent,
  theme,
  onClose,
  onSaveCurrent,
  onRestore,
  onDelete,
  onClearAll,
}: HistoryDrawerProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#0F172A]/35 dark:bg-black/60 backdrop-blur-[1px]"
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Saved history"
        className={`relative z-10 flex h-full w-full max-w-sm flex-col shadow-2xl ${theme.drawerShell}`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-2 px-4 py-3 shrink-0 ${theme.drawerHeader}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Clock
              size={15}
              strokeWidth={2}
              className={`shrink-0 ${theme.drawerIcon}`}
              aria-hidden="true"
            />
            <h2 className={`text-sm font-bold tracking-tight truncate ${theme.drawerTitle}`}>
              History
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onSaveCurrent}
              disabled={!canSaveCurrent}
              aria-label="Save current draft"
              className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 text-xs font-semibold rounded-md border disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-150 cursor-pointer whitespace-nowrap ${theme.drawerSaveButton}`}
            >
              <BookmarkPlus size={13} strokeWidth={2} aria-hidden="true" />
              <span>Save current</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              title="Close"
              className={`inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors duration-150 cursor-pointer ${theme.drawerCloseButton}`}
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Draft List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {drafts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <Clock
                size={24}
                strokeWidth={1.75}
                className="text-[#94A3B8] dark:text-[#334155] mb-2.5"
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                No saved drafts yet.
              </p>
            </div>
          ) : (
            drafts.map((draft) => {
              const preview = formatDraftPreview(draft);
              const timestamp = formatDraftTimestamp(draft.savedAt);
              const usesUnicodePreview = Boolean(draft.unicodeText.trim());

              return (
                <div
                  key={draft.id}
                  className={`group relative flex items-start gap-2 rounded-lg border transition-colors duration-150 ${theme.drawerCard}`}
                >
                  <button
                    type="button"
                    onClick={() => onRestore(draft)}
                    aria-label={`Restore draft: ${preview}`}
                    className="flex-1 min-w-0 text-left p-3 pr-10 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1D4ED8] dark:focus-visible:outline-[#60A5FA] rounded-lg cursor-pointer"
                  >
                    <p
                      className={`leading-[1.6] text-[#0F172A] dark:text-[#F1F5F9] line-clamp-2 break-words ${
                        usesUnicodePreview
                          ? 'font-devanagari text-[13.5px]'
                          : 'font-krutidev text-[18px]'
                      }`}
                    >
                      {preview}
                    </p>
                    <span className="mt-1.5 block text-[11px] font-medium text-[#52657A] dark:text-[#94A3B8] tabular-nums">
                      {timestamp}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDelete(draft.id);
                    }}
                    aria-label="Delete draft"
                    title="Delete"
                    className="absolute top-2.5 right-2.5 inline-flex items-center justify-center min-h-[28px] min-w-[28px] rounded-md text-[#94A3B8] dark:text-[#64748B] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEE2E2]/70 dark:hover:bg-[#7F1D1D]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] transition-colors duration-150 cursor-pointer"
                  >
                    <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {drafts.length > 0 && (
          <div
            className={`px-4 py-2.5 border-t flex items-center justify-between shrink-0 ${theme.drawerFooter}`}
          >
            <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] tabular-nums">
              {drafts.length} {drafts.length === 1 ? 'draft' : 'drafts'}
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 min-h-[30px] px-2.5 text-xs font-semibold rounded-md text-[#475569] dark:text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-[#F87171] hover:bg-[#FEE2E2]/70 dark:hover:bg-[#7F1D1D]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DC2626] transition-colors duration-150 cursor-pointer"
            >
              <Trash2 size={13} strokeWidth={2} aria-hidden="true" />
              <span>Clear all</span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
});
