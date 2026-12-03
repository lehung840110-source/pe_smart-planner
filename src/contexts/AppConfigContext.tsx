import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  APP_CONFIG_UPDATED_EVENT,
  DEFAULT_APP_CONFIG,
  LiveAppConfig,
  fetchServerAppConfig,
  loadCachedAppConfig,
  saveServerAppConfig,
  subscribeFirestoreAppConfig
} from '../services/appConfigService';

interface AppConfigContextValue {
  appConfig: LiveAppConfig;
  isConfigSynced: boolean;
  refreshAppConfig: () => Promise<LiveAppConfig>;
  updateAppConfig: (
    patch: Partial<LiveAppConfig>,
    token: string | null | undefined
  ) => Promise<{ success: boolean; config: LiveAppConfig; syncedToServer: boolean; error?: string }>;
  resetAppConfigToDefault: (
    token: string | null | undefined
  ) => Promise<{ success: boolean; config: LiveAppConfig; syncedToServer: boolean; error?: string }>;
}

const AppConfigContext = createContext<AppConfigContextValue>({
  appConfig: DEFAULT_APP_CONFIG,
  isConfigSynced: false,
  refreshAppConfig: async () => DEFAULT_APP_CONFIG,
  updateAppConfig: async () => ({
    success: false,
    config: DEFAULT_APP_CONFIG,
    syncedToServer: false
  }),
  resetAppConfigToDefault: async () => ({
    success: false,
    config: DEFAULT_APP_CONFIG,
    syncedToServer: false
  })
});

export const AppConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appConfig, setAppConfig] = useState<LiveAppConfig>(() => loadCachedAppConfig());
  const [isConfigSynced, setIsConfigSynced] = useState<boolean>(false);

  const refreshAppConfig = useCallback(async () => {
    const remote = await fetchServerAppConfig();
    if (remote) {
      setAppConfig(remote);
      setIsConfigSynced(true);
      return remote;
    }
    return loadCachedAppConfig();
  }, []);

  useEffect(() => {
    let alive = true;
    let unsubscribeCloud: (() => void) | null = null;

    const initTimer = window.setTimeout(() => {
      if (!alive) return;
      fetchServerAppConfig()
        .then((remote) => {
          if (alive && remote) {
            setAppConfig(remote);
            setIsConfigSynced(true);
          }
        })
        .finally(() => {
          if (!alive) return;
          if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
          unsubscribeCloud = subscribeFirestoreAppConfig((cloudConfig) => {
            if (alive) {
              setAppConfig(cloudConfig);
              setIsConfigSynced(true);
            }
          });
        });
    }, 350);

    const handleSync = (ev: Event) => {
      const detail = (ev as CustomEvent<LiveAppConfig>).detail;
      if (detail) {
        setAppConfig(detail);
      }
    };
    const handleOnline = () => {
      fetchServerAppConfig().then((remote) => {
        if (alive && remote) {
          setAppConfig(remote);
          setIsConfigSynced(true);
        }
      });
    };

    window.addEventListener(APP_CONFIG_UPDATED_EVENT, handleSync);
    window.addEventListener('online', handleOnline);
    return () => {
      alive = false;
      window.clearTimeout(initTimer);
      unsubscribeCloud?.();
      window.removeEventListener(APP_CONFIG_UPDATED_EVENT, handleSync);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const updateAppConfig = useCallback(
    async (patch: Partial<LiveAppConfig>, token: string | null | undefined) => {
      const result = await saveServerAppConfig(patch, token);
      if (result.success) {
        setAppConfig(result.config);
        setIsConfigSynced(result.syncedToServer);
      }
      return result;
    },
    []
  );

  const resetAppConfigToDefault = useCallback(
    async (token: string | null | undefined) => {
      const result = await saveServerAppConfig({ ...DEFAULT_APP_CONFIG, updatedAt: Date.now() }, token);
      if (result.success) {
        setAppConfig(result.config);
        setIsConfigSynced(result.syncedToServer);
      }
      return result;
    },
    []
  );

  const contextValue = useMemo<AppConfigContextValue>(
    () => ({
      appConfig,
      isConfigSynced,
      refreshAppConfig,
      updateAppConfig,
      resetAppConfigToDefault
    }),
    [appConfig, isConfigSynced, refreshAppConfig, updateAppConfig, resetAppConfigToDefault]
  );

  return (
    <AppConfigContext.Provider value={contextValue}>
      {children}
    </AppConfigContext.Provider>
  );
};

export function useAppConfig(): AppConfigContextValue {
  return useContext(AppConfigContext);
}
