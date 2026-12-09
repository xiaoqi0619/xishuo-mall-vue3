import { onBeforeUnmount, ref } from 'vue';

export function useNotice(durationMs = 2600) {
  const notice = ref('');
  const noticeType = ref<'ok' | 'error'>('ok');
  let timer: ReturnType<typeof setTimeout> | null = null;

  function showNotice(msg: string, type: 'ok' | 'error' = 'ok'): void {
    notice.value = msg;
    noticeType.value = type;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      if (notice.value === msg) notice.value = '';
      timer = null;
    }, durationMs);
  }

  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer);
  });

  return {
    notice,
    noticeType,
    showNotice,
  };
}
