import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Currency, Market } from '@/types/carnet';

interface SettingsContextValue {
  market: Market;
  distanceUnit: 'km';
  volumeUnit: 'L';
  currency: Currency;
  privacyAccepted: boolean;
  setMarket: (market: Market) => void;
  setCurrency: (currency: Currency) => void;
  setPrivacyAccepted: (value: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [market, setMarketState] = useState<Market>('FR_EU');
  const [currency, setCurrency] = useState<Currency>('EUR');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  const value = useMemo<SettingsContextValue>(
    () => ({
      market,
      distanceUnit: 'km',
      volumeUnit: 'L',
      currency,
      privacyAccepted,
      setMarket(next) {
        setMarketState(next);
        setCurrency(next === 'FR_EU' ? 'EUR' : 'CAD');
      },
      setCurrency,
      setPrivacyAccepted,
    }),
    [currency, market, privacyAccepted],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (!value) throw new Error('useSettings doit être utilisé dans SettingsProvider.');
  return value;
}
