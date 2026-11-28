import { formatDistanceToNow } from 'date-fns';

export function timeAgo(date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export const LANGUAGES = [
  'typescript', 'javascript', 'python', 'java', 'go', 'rust', 'cpp', 'html', 'css', 'sql',
];

export const LANGUAGE_ICONS = {
  typescript: '🔷',
  javascript: '🟨',
  python: '🐍',
  java: '☕',
  go: '🐹',
  rust: '🦀',
  cpp: '⚙️',
  html: '🌐',
  css: '🎨',
  sql: '🗄️',
};
