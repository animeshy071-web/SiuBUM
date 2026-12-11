import { useState, useEffect } from 'react';
import { storage } from '../services/storage';

export function useUserSession() {
  const [activeTheme, setActiveTheme] = useState(() => storage.getString('siuThemeV2', 'forge'));
  const [user, setUser] = useState(() => storage.getObject('siuUser'));

  // Sync to storage
  useEffect(() => { storage.setString('siuThemeV2', activeTheme); }, [activeTheme]);

  const handleLogin = (userData) => {
    storage.setObject('siuUser', userData);
    setUser(userData);
  };

  const name = user?.name ?? '';
  const isLoggedIn = user !== null;

  return {
    activeTheme,
    setActiveTheme,
    user,
    name,
    isLoggedIn,
    handleLogin,
  };
}
