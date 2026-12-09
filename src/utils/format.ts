import type { OrderStatus } from '@/types/mall';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateTime(iso: string, withSeconds = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const base = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  return withSeconds ? `${base}:${pad2(d.getSeconds())}` : base;
}

export function formatShortDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function orderStatusLabel(
  status: OrderStatus,
  variant: 'short' | 'buyer' = 'short'
): string {
  if (status === 'paid') return variant === 'buyer' ? '已支付 · 待发货' : '待发货';
  if (status === 'shipped') return variant === 'buyer' ? '已发货 · 待收货' : '已发货';
  if (status === 'completed') return '已完成';
  if (status === 'refund_pending') return variant === 'buyer' ? '售后处理中' : '待处理售后';
  if (status === 'refunded') return '已退款';
  return '已取消';
}

export function auditModuleLabel(module: string): string {
  if (module === 'product') return '商品';
  if (module === 'order') return '订单';
  if (module === 'user') return '用户';
  if (module === 'review') return '评价';
  return '系统';
}
