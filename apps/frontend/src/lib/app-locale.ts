"use client";

import { useCallback, useSyncExternalStore } from "react";

export type AppLocale = "th" | "en";

export const APP_LOCALE_STORAGE_KEY = "pronexia.locale";
export const APP_LOCALE_CHANGE_EVENT = "pronexia-locale-change";

function getLocaleSnapshot(): AppLocale {
  try {
    const saved = window.localStorage.getItem(APP_LOCALE_STORAGE_KEY);
    return saved === "en" ? "en" : "th";
  } catch {
    return "th";
  }
}

function getLocaleServerSnapshot(): AppLocale {
  return "th";
}

function subscribeLocale(onStoreChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === APP_LOCALE_STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(APP_LOCALE_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(APP_LOCALE_CHANGE_EVENT, onStoreChange);
  };
}

export function setAppLocale(next: AppLocale) {
  try {
    window.localStorage.setItem(APP_LOCALE_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors.
  }
  window.dispatchEvent(new Event(APP_LOCALE_CHANGE_EVENT));
}

export function useAppLocale(): { locale: AppLocale; isTh: boolean; setLocale: (next: AppLocale) => void } {
  const locale = useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getLocaleServerSnapshot);
  const setLocale = useCallback((next: AppLocale) => {
    setAppLocale(next);
  }, []);
  return { locale, isTh: locale === "th", setLocale };
}
