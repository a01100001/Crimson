'use client';
import { fmt } from '@/i18n';
import { useApp } from '../AppContext';
import { TopBar } from '../Chrome';
import { WeatherCard } from '../WeatherCard';
import { ComfortRow } from '../care/Comfort';
import { CupboardCard, CupboardRow } from '../care/Cupboard';
import { FromHer, greeting } from './Today';

/** His Today when her cycle isn't on this phone. It's a whole page, not one with holes in it, and it doesn't mention that. */
export function PlainDay() {
  const { s, prefs } = useApp();
  return (
    <main className="screen">
      <TopBar />
      <h1>{fmt(s.today[greeting(new Date().getHours())], { hitap: prefs.hisName || '' }).replace(' ,', ',').replace(' .', '.')}</h1>
      <CupboardCard />
      <FromHer />
      <WeatherCard />
      <ComfortRow />
      <CupboardRow />
    </main>
  );
}
