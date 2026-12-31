import { Mascot, type Mood } from '../components/Mascot.tsx'

/** Placeholder for tabs that are not part of the design preview. */
export const Soon = ({ title }: { title: string }) => (
  <main className="flex min-h-dvh flex-col items-center justify-center px-5 pb-28 text-center">
    <Mascot mood="sleep" className="w-48" />
    <h1 className="mt-6 text-2xl font-black">{title}</h1>
    <p className="mt-1 text-muted">این بخش بعد از تایید طراحی ساخته می‌شه.</p>
  </main>
)

const moods: [Mood, string][] = [['idle', 'عادی'], ['happy', 'موفقیت'], ['oops', 'اشتباه'], ['sleep', 'صفحه‌ی خالی'], ['offline', 'آفلاین']]

/** Dev only: all the mascot's reactions side by side. */
export const MascotSheet = () => (
  <main className="grid grid-cols-2 gap-8 bg-hero p-8">
    {moods.map(([mood, label]) => (
      <figure key={mood} className="text-center"><Mascot mood={mood} className="w-full" /><figcaption className="mt-3 font-bold">{label}</figcaption></figure>
    ))}
  </main>
)
