import { CalendarEvent } from '@/types/calendar';

function toIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function parseValidDate(iso: string | undefined | null): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

function escapeIcs(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportEventsToIcs(
  events: CalendarEvent[],
  filename = 'the-daily-system.ics'
): number {
  const stamp = toIcsDate(new Date());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Daily System//Personal Productivity//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:The Daily System',
  ];

  let exportedCount = 0;

  for (const ev of events) {
    const start = parseValidDate(ev.start_at);
    if (!start) continue;

    const parsedEnd = parseValidDate(ev.end_at);
    const end =
      parsedEnd && parsedEnd.getTime() > start.getTime()
        ? parsedEnd
        : new Date(start.getTime() + 60 * 60 * 1000);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.id}@thedailysystem.local`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${toIcsDate(start)}`);
    lines.push(`DTEND:${toIcsDate(end)}`);
    lines.push(`SUMMARY:${escapeIcs(ev.title || 'Untitled Event')}`);

    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcs(ev.description)}`);
    }

    const maybeLocation = (ev as CalendarEvent & { location?: string }).location;
    if (maybeLocation) {
      lines.push(`LOCATION:${escapeIcs(maybeLocation)}`);
    }

    lines.push('END:VEVENT');
    exportedCount += 1;
  }

  lines.push('END:VCALENDAR', '');

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  triggerDownload(blob, filename);

  return exportedCount;
}