// 仅用于未登录游客态的本地搜索历史与意图统计；
// 登录用户全程由后端按 userId 独立持久化（/api/user/search-prefs），实现不同账号严格隔离。
const GUEST_HISTORY_KEY = 'XISHUO_GUEST_SEARCH_HISTORY';
const GUEST_INTENT_FREQ_KEY = 'XISHUO_GUEST_SEARCH_INTENT_FREQ';
const LEGACY_HISTORY_KEY = 'XISHUO_SEARCH_HISTORY';
const LEGACY_INTENT_FREQ_KEY = 'XISHUO_SEARCH_INTENT_FREQ';
const MAX_HISTORY = 8;

interface IntentEntry {
  count: number;
  lastAt: number;
}

// 清理早期未区分账号的旧版全局键，避免串号污染
export function purgeLegacyUnscopedSearchStorage(): void {
  try {
    localStorage.removeItem(LEGACY_HISTORY_KEY);
    localStorage.removeItem(LEGACY_INTENT_FREQ_KEY);
  } catch {
    // ignore
  }
}

export function getGuestSearchHistory(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function pushGuestSearchHistory(keyword: string): string[] {
  const clean = keyword.trim();
  if (!clean) return getGuestSearchHistory();
  const next = [clean, ...getGuestSearchHistory().filter((item) => item !== clean)].slice(0, MAX_HISTORY);
  localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next));
  recordGuestSearchIntent(clean);
  return next;
}

export function recordGuestSearchIntent(keyword: string): void {
  const clean = keyword.trim();
  if (!clean) return;
  try {
    const raw = localStorage.getItem(GUEST_INTENT_FREQ_KEY);
    const map: Record<string, IntentEntry> = raw ? JSON.parse(raw) : {};
    const prev = map[clean] || { count: 0, lastAt: 0 };
    map[clean] = { count: prev.count + 1, lastAt: Date.now() };
    localStorage.setItem(GUEST_INTENT_FREQ_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function getGuestTopSearchIntent(): { keyword: string; count: number } {
  try {
    const raw = localStorage.getItem(GUEST_INTENT_FREQ_KEY);
    const map: Record<string, IntentEntry> = raw ? JSON.parse(raw) : {};
    let bestKeyword = '';
    let bestCount = 0;
    let bestLastAt = 0;
    Object.entries(map).forEach(([kw, entry]) => {
      if (
        entry &&
        (entry.count > bestCount || (entry.count === bestCount && entry.lastAt > bestLastAt))
      ) {
        bestKeyword = kw;
        bestCount = entry.count;
        bestLastAt = entry.lastAt;
      }
    });
    return { keyword: bestKeyword, count: bestCount };
  } catch {
    return { keyword: '', count: 0 };
  }
}

export function clearGuestSearchHistory(): void {
  localStorage.removeItem(GUEST_HISTORY_KEY);
  localStorage.removeItem(GUEST_INTENT_FREQ_KEY);
}
