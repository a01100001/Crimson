// The labels for looking after his body. What Foküs says about it is with his
// other lines (content/fokus/lines/13-grow.txt).
import type { Lang } from '@/i18n';
import type { Stage } from '@/fokus/growth';

const en = {
  open: 'Look after him',
  title: 'Looking after Foküs',
  lead: 'He changes slowly with what he eats and how much he moves. Nothing bad happens if you forget: he just drifts back to his old self.',
  wheel: 'Square wheel',
  lift: 'Deadlifts',
  comb: 'Comb him',
  today: 'Today: {meals} of {limit} treats, {sport} of {sportMax} workouts',
  stages: { 1: 'Twig', 2: 'Trim', 3: 'Factory settings', 4: 'Cushion', 5: 'Planet' } as Record<Stage, string>,
  shape: 'His shape: {stage}',
  muscle: 'muscle {n}%',
  fur: 'fur {n}%',
  messy: 'messy',
  wet: 'wet from the rain',
  week: 'Her last 7 days: {meals} treats, {yard} walks, {sport} workouts, combed on {comb} days',
  hisOwn: 'What you do here plays on your phone only. His shape follows what {her} does.',
};
const ar: typeof en = {
  open: 'اعتني بيه', // ?
  title: 'نعتنوا بفوكوس', // ?
  lead: 'يتبدّل شوية شوية بالماكلة وقدّاش يتحرك. لو نسيتي ما يصير شي: يرجع كيف كان بشوية.', // ?
  wheel: 'العجلة المربّعة', // ?
  lift: 'رفع الحديد', // ?
  comb: 'مشّطيه', // ?
  today: 'اليوم: {meals} من {limit} حلويات، {sport} من {sportMax} تمارين', // ?
  stages: { 1: 'عود', 2: 'رشيق', 3: 'كيف ما جا', 4: 'مخدّة', 5: 'كوكب' }, // ?
  shape: 'شكله: {stage}',
  muscle: 'عضلات {n}%',
  fur: 'فرو {n}%',
  messy: 'منكوش', // ?
  wet: 'مبلول من المطر',
  week: 'آخر 7 أيام: {meals} حلويات، {yard} خرجات، {sport} تمارين، تمشّط {comb} أيام', // ?
  hisOwn: 'اللي تديره هنا يبان على تليفونك بس. شكله يمشي على اللي تديره {her}.', // ?
};
export const GROW: Record<Lang, typeof en> = { en, ar };
