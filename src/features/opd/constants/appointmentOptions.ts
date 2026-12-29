export const weekdayOptions = [
  { value: 'MONDAY', label: 'Monday' },
  { value: 'TUESDAY', label: 'Tuesday' },
  { value: 'WEDNESDAY', label: 'Wednesday' },
  { value: 'THURSDAY', label: 'Thursday' },
  { value: 'FRIDAY', label: 'Friday' },
  { value: 'SATURDAY', label: 'Saturday' },
  { value: 'SUNDAY', label: 'Sunday' },
  { value: 'ALL_DAYS', label: 'All Days' },
];

export const tokenBlockNatureOptions = [
  { value: 'NONE', label: 'None' },
  { value: 'EVEN_TOKEN', label: 'Block Even Tokens' },
  { value: 'ODD_TOKEN', label: 'Block Odd Tokens' },
];

export const slotStatusColors: Record<string, string> = {
  WAITING: '#ffffff',
  BLOCK: '#f8bbd0',
  CANCEL: '#ffab91',
  POSTPONE: '#ffe082',
};
