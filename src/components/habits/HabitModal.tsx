import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { X, AlertCircle, Check, Loader2 } from 'lucide-react';
import { Habit, HabitFrequency, HabitType, Priority } from '@/types/database';

const habitSchema = z
  .object({
    name: z.string().trim().min(1, 'Habit name is required').max(80, 'Max 80 characters'),
    description: z.string().max(300, 'Max 300 characters').optional(),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Enter a valid hex color'),
    habit_type: z.enum(['binary', 'numeric', 'duration', 'quantity', 'reduction', 'custom']),
    target_value: z.coerce.number().positive('Target must be greater than 0'),
    target_unit: z.string().max(24, 'Max 24 characters').optional(),
    start_date: z.string().min(1, 'Start date is required'),
    end_date: z.string().optional(),
    frequency: z.enum(['daily', 'weekdays', 'weekly', 'custom']),
    selected_weekdays: z.array(z.number()).min(1, 'Select at least one day'),
    priority: z.enum(['low', 'medium', 'high', 'critical']),
  })
  .refine(
    (data) => !data.end_date || data.end_date >= data.start_date,
    { message: 'End date cannot be before start date', path: ['end_date'] }
  );

export type HabitFormValues = z.infer<typeof habitSchema>;

const COLORS = [
  '#588157',
  '#7c5c3e',
  '#d48b6c',
  '#3b6a8c',
  '#8c5238',
  '#6B8F71',
  '#A3B18A',
];

const WEEKDAYS = [
  { value: 1, label: 'M' },
  { value: 2, label: 'T' },
  { value: 3, label: 'W' },
  { value: 4, label: 'T' },
  { value: 5, label: 'F' },
  { value: 6, label: 'S' },
  { value: 0, label: 'S' },
];

export function HabitModal({
  open,
  editingHabit,
  onClose,
  onSave,
}: {
  open: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (values: HabitFormValues) => Promise<void>;
}) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<HabitFormValues>({
    defaultValues: {
      name: '',
      description: '',
      color: '#588157',
      habit_type: 'binary',
      target_value: 1,
      target_unit: 'times',
      start_date: new Date().toISOString().slice(0, 10),
      end_date: '',
      frequency: 'daily',
      selected_weekdays: [1, 2, 3, 4, 5, 6, 0],
      priority: 'medium',
    },
  });

  useEffect(() => {
    setSubmitError(null);
    if (editingHabit) {
      reset({
        name: editingHabit.name,
        description: editingHabit.description ?? '',
        color: editingHabit.color || '#588157',
        habit_type: editingHabit.habit_type as HabitType,
        target_value: Number(editingHabit.target_value),
        target_unit: editingHabit.target_unit ?? '',
        start_date: editingHabit.start_date,
        end_date: editingHabit.end_date ?? '',
        frequency: editingHabit.frequency as HabitFrequency,
        selected_weekdays: editingHabit.selected_weekdays,
        priority: editingHabit.priority as Priority,
      });
    } else {
      reset({
        name: '',
        description: '',
        color: '#588157',
        habit_type: 'binary',
        target_value: 1,
        target_unit: 'times',
        start_date: new Date().toISOString().slice(0, 10),
        end_date: '',
        frequency: 'daily',
        selected_weekdays: [1, 2, 3, 4, 5, 6, 0],
        priority: 'medium',
      });
    }
  }, [editingHabit, open, reset]);

  // Escape key close & body scroll lock
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const selectedColor = watch('color');
  const selectedDays = watch('selected_weekdays');
  const frequency = watch('frequency');

  const handleFrequencyChange = (nextFreq: HabitFrequency) => {
    setValue('frequency', nextFreq);
    if (nextFreq === 'daily') {
      setValue('selected_weekdays', [1, 2, 3, 4, 5, 6, 0]);
    } else if (nextFreq === 'weekdays') {
      setValue('selected_weekdays', [1, 2, 3, 4, 5]);
    }
  };

  const toggleDay = (d: number) => {
    const next = selectedDays.includes(d)
      ? selectedDays.filter((x) => x !== d)
      : [...selectedDays, d];
    setValue('selected_weekdays', next.length ? next : [d]);
  };

  const onFormSubmit = async (rawValues: HabitFormValues) => {
    clearErrors();
    setSubmitError(null);

    const parsed = habitSchema.safeParse(rawValues);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof HabitFormValues | undefined;
        if (field) {
          setError(field, { type: 'manual', message: issue.message });
        }
      }
      return;
    }

    try {
      await onSave(parsed.data);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save habit.');
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2.5 text-sm text-[#2e241d] outline-none transition focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]';
  const labelClass =
    'mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#7c7063] dark:text-[#a69e92]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1612]/65 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="habit-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#e6dfd3] bg-[#faf7f0] p-6 shadow-2xl dark:border-white/10 dark:bg-[#161c18]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between border-b border-[#ece5d9] pb-4 dark:border-white/10">
          <div>
            <h2
              id="habit-modal-title"
              className="font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]"
            >
              {editingHabit ? 'Edit Habit' : 'Create New Habit'}
            </h2>
            <p className="mt-0.5 text-xs text-[#7c7063] dark:text-[#a69e92]">
              Define a clear target, schedule, and priority.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-2 text-[#7c7063] transition hover:bg-[#efe5d8] hover:text-[#2e241d] dark:hover:bg-white/10 dark:hover:text-[#f5f2eb]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
          <div>
            <label className={labelClass}>Name</label>
            <input
              {...register('name')}
              placeholder="e.g., Practice DSA"
              className={inputClass}
              autoFocus
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <label className={labelClass}>Description (optional)</label>
            <textarea
              rows={2}
              {...register('description')}
              placeholder="Why this habit matters..."
              className={inputClass}
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Type</label>
              <select {...register('habit_type')} className={inputClass}>
                <option value="binary">Binary (Done / Not)</option>
                <option value="numeric">Numeric</option>
                <option value="duration">Duration (min)</option>
                <option value="quantity">Quantity</option>
                <option value="reduction">Reduction (limit)</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Priority</label>
              <select {...register('priority')} className={inputClass}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Target Value</label>
              <input
                type="number"
                step="any"
                min="0"
                {...register('target_value')}
                className={`${inputClass} tabular-nums`}
              />
              {errors.target_value && (
                <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.target_value.message}
                </p>
              )}
            </div>
            <div>
              <label className={labelClass}>Unit</label>
              <input
                {...register('target_unit')}
                placeholder="pages, mins, liters..."
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start Date</label>
              <input
                type="date"
                {...register('start_date')}
                className={`${inputClass} tabular-nums`}
              />
            </div>
            <div>
              <label className={labelClass}>End Date (optional)</label>
              <input
                type="date"
                {...register('end_date')}
                className={`${inputClass} tabular-nums`}
              />
              {errors.end_date && (
                <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.end_date.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className={labelClass}>Frequency</label>
            <select
              value={frequency}
              onChange={(e) => handleFrequencyChange(e.target.value as HabitFrequency)}
              className={inputClass}
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekly">Weekly (Custom days)</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          {(frequency === 'weekly' || frequency === 'custom') && (
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((d) => {
                const active = selectedDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-semibold transition ${
                      active
                        ? 'border-[#7c5c3e] bg-[#7c5c3e] text-white shadow-sm'
                        : 'border-[#dfd8cb] bg-white text-[#7c7063] hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#a69e92]'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
              {errors.selected_weekdays && (
                <p className="w-full text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.selected_weekdays.message}
                </p>
              )}
            </div>
          )}

          <div>
            <label className={labelClass}>Accent Color</label>
            <div className="flex flex-wrap items-center gap-2.5">
              {COLORS.map((hex) => {
                const active = selectedColor?.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setValue('color', hex)}
                    className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                      active
                        ? 'scale-110 ring-2 ring-[#2e241d] ring-offset-2 ring-offset-[#faf7f0] dark:ring-[#f5f2eb] dark:ring-offset-[#161c18]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}

              <input
                type="color"
                value={selectedColor}
                onChange={(e) => setValue('color', e.target.value)}
                aria-label="Pick custom color"
                className="h-8 w-10 cursor-pointer rounded-lg border border-[#dfd8cb] bg-white p-0.5 dark:border-white/15 dark:bg-[#0f1411]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#ece5d9] pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#dfd8cb] bg-white px-5 py-2 text-xs font-semibold text-[#5e5246] transition hover:border-[#7c5c3e] hover:text-[#2e241d] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4a7859] px-6 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3d664a] disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting ? 'Saving...' : editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}