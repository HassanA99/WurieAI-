import * as React from "react";
import { useAuth } from "@/src/contexts/AuthContext";

export type UiLanguage = "en" | "fr";

export const SUPPORTED_COUNTRY_OPTIONS = [
  "All",
  "Guinea",
  "Senegal",
  "Mali",
  "Ivory Coast",
  "Burkina Faso",
  "Nigeria",
  "Cameroon",
] as const;

export type CountryOption = (typeof SUPPORTED_COUNTRY_OPTIONS)[number];

export interface ProApplicationSummary {
  id: string;
  fullName: string;
  headline: string;
  specialty: string;
  country: string;
  city: string;
  licenseRef: string;
  consultationModel: string;
  verificationStatus: string;
  completedReferrals: number;
}

export interface UserPreferencesState {
  uiLanguage: UiLanguage;
  defaultCountry: string;
  defaultChatLanguage: string;
  defaultScript: "Latin" | "Adlam" | "N'Ko";
  voiceRepliesEnabled: boolean;
  isDialectExpert: boolean;
  displayName: string | null;
  email: string;
  plan: string;
  role: string;
}

interface LanguageContextValue {
  uiLang: UiLanguage;
  setUiLang: (lang: UiLanguage) => void;
  toggleUiLang: () => void;
  t: (en: string, fr: string) => string;
  defaultCountry: string;
  defaultChatLanguage: string;
  defaultScript: "Latin" | "Adlam" | "N'Ko";
  voiceRepliesEnabled: boolean;
  isDialectExpert: boolean;
  preferences: UserPreferencesState | null;
  proApplication: ProApplicationSummary | null;
  loadingPrefs: boolean;
  refreshPreferences: () => Promise<void>;
  savePreferences: (patch: {
    displayName?: string;
    uiLanguage?: UiLanguage;
    defaultCountry?: string;
    defaultChatLanguage?: string;
    defaultScript?: "Latin" | "Adlam" | "N'Ko";
    voiceRepliesEnabled?: boolean;
  }) => Promise<boolean>;
}

const LanguageContext = React.createContext<LanguageContextValue | null>(null);

const UI_LANG_KEY = "wurie-ui-lang";
const DEFAULT_COUNTRY_KEY = "wurie-default-country";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { user, getFreshToken } = useAuth();

  const [uiLang, setUiLangState] = React.useState<UiLanguage>(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem(UI_LANG_KEY);
      if (saved === "fr" || saved === "en") return saved;
      const nav = window.navigator?.language?.toLowerCase() || "";
      if (nav.startsWith("fr")) return "fr";
    }
    return "en";
  });

  const [defaultCountry, setDefaultCountry] = React.useState<string>(() => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem(DEFAULT_COUNTRY_KEY) || "All";
    }
    return "All";
  });
  const [defaultChatLanguage, setDefaultChatLanguage] =
    React.useState<string>("Auto");
  const [defaultScript, setDefaultScript] = React.useState<
    "Latin" | "Adlam" | "N'Ko"
  >("Latin");
  const [voiceRepliesEnabled, setVoiceRepliesEnabled] = React.useState(false);
  const [isDialectExpert, setIsDialectExpert] = React.useState(false);
  const [preferences, setPreferences] =
    React.useState<UserPreferencesState | null>(null);
  const [proApplication, setProApplication] =
    React.useState<ProApplicationSummary | null>(null);
  const [loadingPrefs, setLoadingPrefs] = React.useState(false);

  React.useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = uiLang;
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem(UI_LANG_KEY, uiLang);
    }
  }, [uiLang]);

  const refreshPreferences = React.useCallback(async () => {
    if (!user) {
      setPreferences(null);
      setProApplication(null);
      setIsDialectExpert(false);
      return;
    }
    setLoadingPrefs(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/user/preferences", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.preferences) {
        const p = data.preferences as UserPreferencesState;
        setPreferences(p);
        if (p.uiLanguage === "fr" || p.uiLanguage === "en") {
          setUiLangState(p.uiLanguage);
        }
        if (p.defaultCountry) {
          setDefaultCountry(p.defaultCountry);
          window.localStorage.setItem(DEFAULT_COUNTRY_KEY, p.defaultCountry);
        }
        if (p.defaultChatLanguage) setDefaultChatLanguage(p.defaultChatLanguage);
        if (
          p.defaultScript === "Latin" ||
          p.defaultScript === "Adlam" ||
          p.defaultScript === "N'Ko"
        ) {
          setDefaultScript(p.defaultScript);
        }
        setVoiceRepliesEnabled(Boolean(p.voiceRepliesEnabled));
        setIsDialectExpert(Boolean(p.isDialectExpert));
      }
      setProApplication(
        (data?.proApplication as ProApplicationSummary | null) ?? null
      );
    } catch {
      // ignore offline preference sync
    } finally {
      setLoadingPrefs(false);
    }
  }, [user, getFreshToken]);

  React.useEffect(() => {
    void refreshPreferences();
  }, [refreshPreferences]);

  const savePreferences = React.useCallback(
    async (patch: {
      displayName?: string;
      uiLanguage?: UiLanguage;
      defaultCountry?: string;
      defaultChatLanguage?: string;
      defaultScript?: "Latin" | "Adlam" | "N'Ko";
      voiceRepliesEnabled?: boolean;
    }): Promise<boolean> => {
      if (patch.uiLanguage) {
        setUiLangState(patch.uiLanguage);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(UI_LANG_KEY, patch.uiLanguage);
        }
      }
      if (patch.defaultCountry) {
        setDefaultCountry(patch.defaultCountry);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(DEFAULT_COUNTRY_KEY, patch.defaultCountry);
        }
      }
      if (patch.defaultChatLanguage) {
        setDefaultChatLanguage(patch.defaultChatLanguage);
      }
      if (patch.defaultScript) {
        setDefaultScript(patch.defaultScript);
      }
      if (typeof patch.voiceRepliesEnabled === "boolean") {
        setVoiceRepliesEnabled(patch.voiceRepliesEnabled);
      }

      if (!user) return true;
      try {
        const token = await getFreshToken();
        if (!token) return false;
        const res = await fetch("/api/user/preferences", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(patch),
        });
        if (!res.ok) return false;
        const data = await res.json();
        if (data?.preferences) {
          setPreferences(data.preferences as UserPreferencesState);
        }
        return true;
      } catch {
        return false;
      }
    },
    [user, getFreshToken]
  );

  const setUiLang = React.useCallback(
    (next: UiLanguage) => {
      setUiLangState(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(UI_LANG_KEY, next);
      }
      if (user) {
        void savePreferences({ uiLanguage: next });
      }
    },
    [user, savePreferences]
  );

  const toggleUiLang = React.useCallback(() => {
    setUiLang(uiLang === "en" ? "fr" : "en");
  }, [uiLang, setUiLang]);

  const t = React.useCallback(
    (en: string, fr: string) => (uiLang === "fr" ? fr : en),
    [uiLang]
  );

  const value = React.useMemo(
    () => ({
      uiLang,
      setUiLang,
      toggleUiLang,
      t,
      defaultCountry,
      defaultChatLanguage,
      defaultScript,
      voiceRepliesEnabled,
      isDialectExpert,
      preferences,
      proApplication,
      loadingPrefs,
      refreshPreferences,
      savePreferences,
    }),
    [
      uiLang,
      setUiLang,
      toggleUiLang,
      t,
      defaultCountry,
      defaultChatLanguage,
      defaultScript,
      voiceRepliesEnabled,
      isDialectExpert,
      preferences,
      proApplication,
      loadingPrefs,
      refreshPreferences,
      savePreferences,
    ]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = React.useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used inside <LanguageProvider />");
  }
  return ctx;
}
