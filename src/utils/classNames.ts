/**
 * Shared Tailwind class constants to reduce duplication across the app.
 * Use these instead of copy-pasting the same class strings everywhere.
 */

/** Standard text input / select / textarea styling */
export const INPUT_CLASSES =
  'w-full !px-3 !py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-colors';

/** Disabled input styling */
export const INPUT_DISABLED_CLASSES =
  'w-full !px-3 !py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-500';

/** Primary button (blue) */
export const BTN_PRIMARY =
  'flex items-center gap-2 !px-5 !py-2.5 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium';

/** Secondary button (outline/ghost) */
export const BTN_SECONDARY =
  'flex items-center gap-2 !px-4 !py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors';

/** Danger button (red) */
export const BTN_DANGER =
  'flex items-center gap-2 !px-5 !py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm font-medium';

/** Card container */
export const CARD =
  'bg-white rounded-xl border border-slate-200';

/** Page content wrapper */
export const PAGE_CONTENT = 'p-10 space-y-10';

/** Badge / Pill base */
export const BADGE =
  'text-[11px] !px-2 !py-0.5 rounded-full font-medium';
