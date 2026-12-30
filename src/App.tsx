import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GeneratorOptions,
  IdentityRecord,
  LockableField,
  LockedFieldsMap,
  formatIdentityPlain,
  generateBatch,
  generateIdentity,
  generatePassword,
} from './data/identities';
import {
  NameDatabaseStats,
  getNameDatabaseStats,
  initNameDatabase,
  subscribeNameDatabase,
} from './data/nameDatabase';
import { HardwareTopBar } from './components/HardwareTopBar';
import { InstrumentDeck } from './components/InstrumentDeck';
import { BatchExportSection } from './components/BatchExportSection';
import { FieldGuideSection } from './components/FieldGuideSection';

const THEME_STORAGE_KEY = 'identitygen-chassis-theme';

const DEFAULT_OPTIONS: GeneratorOptions = {
  gender: 'random',
  locale: 'US',
  minAge: 18,
  maxAge: 72,
  useNumbers: true,
  birthYearEmail: false,
  multipleFormats: true,
  emailDomain: 'gmail.com',
  emailTag: '',
  passwordLength: 12,
  seed: '',
};

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [options, setOptions] = useState<GeneratorOptions>(DEFAULT_OPTIONS);
  const [lockedFields, setLockedFields] = useState<LockedFieldsMap>({});
  const [seedStep, setSeedStep] = useState<number>(1);

  const [dbStats, setDbStats] = useState<NameDatabaseStats>(() =>
    getNameDatabaseStats()
  );

  const [historyList, setHistoryList] = useState<IdentityRecord[]>(() => {
    const initial = generateIdentity(DEFAULT_OPTIONS);
    return [initial];
  });

  const [currentIdentity, setCurrentIdentity] = useState<IdentityRecord | null>(
    () => historyList[0] ?? null
  );

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeNameDatabase(() => {
      setDbStats(getNameDatabaseStats());
    });
    initNameDatabase();
    return () => {
      unsubscribe();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  const showQuickNotice = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 1800);
  }, []);

  const handleGenerate = useCallback(() => {
    const hasSeed = options.seed.trim().length > 0;
    const stepToUse = hasSeed ? seedStep : 1;
    const next = generateIdentity(options, {
      previous: currentIdentity,
      lockedFields,
      seedStep: stepToUse,
    });
    setCurrentIdentity(next);
    setHistoryList((prev) => [next, ...prev].slice(0, 20));
    if (hasSeed) {
      setSeedStep((s) => s + 1);
    }
  }, [options, seedStep, currentIdentity, lockedFields]);

  const handleReplaySeed = useCallback(() => {
    if (!options.seed.trim()) return;
    const next = generateIdentity(options, {
      previous: currentIdentity,
      lockedFields,
      seedStep: 1,
    });
    setCurrentIdentity(next);
    setHistoryList((prev) => [next, ...prev].slice(0, 20));
    setSeedStep(2);
    showQuickNotice(`Replayed ${options.seed.trim()}#1`);
  }, [options, currentIdentity, lockedFields, showQuickNotice]);

  const handleGenerateBatch = useCallback(
    (count: number) => {
      const hasSeed = options.seed.trim().length > 0;
      const stepToUse = hasSeed ? seedStep : 1;
      const batch = generateBatch(options, count, {
        previous: currentIdentity,
        lockedFields,
        seedStep: stepToUse,
      });
      setCurrentIdentity(batch[0]);
      setHistoryList((prev) => [...batch, ...prev].slice(0, 20));
      if (hasSeed) {
        setSeedStep((s) => s + count);
      }
      showQuickNotice(`Generated ${count} identities`);
    },
    [options, seedStep, currentIdentity, lockedFields, showQuickNotice]
  );

  const handleRegeneratePassword = useCallback(() => {
    if (!currentIdentity) return;
    const nextPassword = generatePassword(options.passwordLength);
    const updated: IdentityRecord = { ...currentIdentity, password: nextPassword };
    setCurrentIdentity(updated);
    setHistoryList((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }, [currentIdentity, options.passwordLength]);

  const handleChangeOptions = useCallback(
    (partial: Partial<GeneratorOptions>) => {
      setOptions((prev) => ({ ...prev, ...partial }));

      if (partial.seed !== undefined) {
        setSeedStep(1);
      }

      if (
        partial.passwordLength !== undefined &&
        currentIdentity &&
        !lockedFields.password
      ) {
        const nextPassword = generatePassword(partial.passwordLength);
        const updated: IdentityRecord = {
          ...currentIdentity,
          password: nextPassword,
        };
        setCurrentIdentity(updated);
        setHistoryList((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
    },
    [currentIdentity, lockedFields.password]
  );

  const handleToggleLock = useCallback((field: LockableField) => {
    setLockedFields((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  }, []);

  const handleUnlockAll = useCallback(() => {
    setLockedFields({});
    showQuickNotice('Unlocked all fields');
  }, [showQuickNotice]);

  const handleClearHistory = useCallback(() => {
    setHistoryList([]);
    setCurrentIdentity(null);
    setSeedStep(1);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleGenerate();
        return;
      }

      if (!currentIdentity) return;

      if (e.key.toLowerCase() === 'c' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        navigator.clipboard
          .writeText(formatIdentityPlain(currentIdentity))
          .then(() => showQuickNotice('Copied full identity'))
          .catch(() => {});
        return;
      }

      const keyMap: Record<string, { label: string; value: string }> = {
        '1': { label: 'First Name', value: currentIdentity.firstName },
        '2': { label: 'Last Name', value: currentIdentity.lastName },
        '3': { label: 'Username', value: currentIdentity.username },
        '4': { label: 'Email', value: currentIdentity.email },
        '5': { label: 'Password', value: currentIdentity.password },
        '6': {
          label: 'Gender',
          value:
            currentIdentity.gender.charAt(0).toUpperCase() +
            currentIdentity.gender.slice(1),
        },
        '7': { label: 'Date of Birth', value: currentIdentity.dateOfBirth },
        '8': { label: 'Phone', value: currentIdentity.phone },
        '9': { label: 'Address', value: currentIdentity.address },
      };

      const match = keyMap[e.key];
      if (match && !e.metaKey && !e.ctrlKey && !e.altKey) {
        navigator.clipboard
          .writeText(match.value)
          .then(() => showQuickNotice(`Copied ${match.label}`))
          .catch(() => {});
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGenerate, currentIdentity, showQuickNotice]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      const root = document.documentElement;
      root.classList.toggle('dark', next === 'dark');
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F2F0] text-[#161615] dark:bg-[#141413] dark:text-[#F2F2F0]">
      <HardwareTopBar />

      <main className="flex-1">
        <InstrumentDeck
          options={options}
          onChangeOptions={handleChangeOptions}
          historyList={historyList}
          currentIdentity={currentIdentity}
          onSelectIdentity={setCurrentIdentity}
          onGenerate={handleGenerate}
          onRegeneratePassword={handleRegeneratePassword}
          onClearHistory={handleClearHistory}
          lockedFields={lockedFields}
          onToggleLock={handleToggleLock}
          onUnlockAll={handleUnlockAll}
          seedStep={seedStep}
          onReplaySeed={handleReplaySeed}
          dbStats={dbStats}
          theme={theme}
          onToggleTheme={handleToggleTheme}
        />

        <BatchExportSection
          historyList={historyList}
          onGenerateBatch={handleGenerateBatch}
        />

        <FieldGuideSection />
      </main>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-sm border border-[#161615] bg-[#161615] px-4 py-2.5 text-xs font-mono font-medium text-white shadow-md dark:border-[#F2F2F0] dark:bg-[#F2F2F0] dark:text-[#161615]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
