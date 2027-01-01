import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { X } from 'lucide-react';
import { Habit, HabitFrequency, HabitType, Priority } from '@/types/database';

const habitSchema = z.object({
  name: z.string().min(1, 'Habit name is required').max(80),
  description: z.string().max(300).optional(),
  color: z.string().min(4),
  habit_type: z.enum(['binary', 'numeric', 'duration', 'quantity', 'reduction', 'custom']),
  target_value: z.coerce.number().positive('Target must be greater than 0'),
  target_unit: z.string().max(24).optional(),
  start_date: z.string().min(1),
  end_date: z.string().optional(),
  frequency: z.enum(['daily', 'weekdays', 'weekly', 'custom']),
  selected_weekdays: z.array(z.number()).min(1, 'Select at least one day'),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
});

export type HabitFormValues = z.infer<typeof habitSchema>;

const COLORS = ['#A3B18A', '#588157', '#344E41', '#D4A373', '#DAD7CD', '#6B8F71', '#8E7C68'];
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
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<HabitFormValues>({
    defaultValues: {
      name: '',
      description: '',
      color: '#A3B18A',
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
    if (editingHabit) {
      reset({
        name: editingHabit.name,
        description: editingHabit.description ?? '',
        color: editingHabit.color,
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
        color: '#A3B18A',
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

  if (!open) return null;

  const selectedColor = watch('color');
  const selectedDays = watch('selected_weekdays');
  const frequency = watch('frequency');

  const toggleDay = (d: number) => {
    const next = selectedDays.includes(d)
      ? selectedDays.filter((x) => x !== d)
      : [...selectedDays, d];
    setValue('selected_weekdays', next.length ? next : [d]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-bg-card p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {editingHabit ? 'Edit Habit' : 'Create New Habit'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSave)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Name</label>
            <input
              {...register('name')}
              placeholder="e.g., Practice DSA"
              className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            />
            {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">
              Description (optional)
            </label>
            <textarea
              rows={2}
              {...register('description')}
              placeholder="Why this habit matters..."
              className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Type</label>
              <select
                {...register('habit_type')}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              >
                <option value="binary">Binary (Done / Not)</option>
                <option value="numeric">Numeric</option>
                <option value="duration">Duration (min)</option>
                <option value="quantity">Quantity</option>
                <option value="reduction">Reduction (limit)</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Priority</label>
              <select
                {...register('priority')}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Target Value
              </label>
              <input
                type="number"
                step="any"
                {...register('target_value')}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">Unit</label>
              <input
                {...register('target_unit')}
                placeholder="pages, mins, liters..."
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Start Date
              </label>
              <input
                type="date"
                {...register('start_date')}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                End Date (optional)
              </label>
              <input
                type="date"
                {...register('end_date')}
                className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-secondary">Frequency</label>
            <select
              {...register('frequency')}
              className="w-full rounded-xl border border-border bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
            >
              <option value="daily">Daily</option>
              <option value="weekdays">Weekdays (Mon–Fri)</option>
              <option value="weekly">Weekly (Custom days)</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          {(frequency === 'weekly' || frequency === 'custom') && (
            <div className="flex gap-2">
              {WEEKDAYS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleDay(d.value)}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-medium transition ${
                    selectedDays.includes(d.value)
                      ? 'border-accent bg-accent/20 text-accent'
                      : 'border-border bg-bg text-text-secondary'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-text-secondary">Color</label>
            <div className="flex gap-2">
              {COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setValue('color', hex)}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    selectedColor === hex ? 'scale-110 border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-accent-forest px-5 py-2 text-sm font-medium text-[#F5F5F5] hover:bg-accent-sage disabled:opacity-60"
            >
              {isSubmitting ? 'Saving...' : editingHabit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}