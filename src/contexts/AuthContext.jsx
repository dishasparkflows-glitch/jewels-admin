import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authAPI, tenantsAPI, modulesAPI } from '../api/services';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

function readPreviewTenant() {
  try {
    const raw = sessionStorage.getItem('previewTenant');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);
  const [previewTenant, setPreviewTenant] = useState(() => readPreviewTenant());
  const [envTenantAccess, setEnvTenantAccess] = useState(null);
  const [dbModules, setDbModules] = useState([]);
  const [modulesLoaded, setModulesLoaded] = useState(false);

  const refreshModules = useCallback(async () => {
    try {
      const modRes = await modulesAPI.getLookup({ status: 'all' });
      const rows = modRes.data?.data;
      const list = Array.isArray(rows) ? rows : [];
      setDbModules(list);
      return list;
    } catch {
      // Keep existing state if modules endpoint fails transiently
      return null;
    } finally {
      setModulesLoaded(true);
    }
  }, []);

  const fetchUser = useCallback(async () => {
    try {
      const { data } = await authAPI.getMe();
      setUser(data.data);

      await refreshModules();

      // If Vite is configured for a specific tenant deployment, fetch its allowed modules
      const envTenantId = import.meta.env.VITE_TENANT_ID;
      if (envTenantId) {
        try {
          const accessRes = await tenantsAPI.getAccess({ tenantId: envTenantId });
          if (accessRes.data?.data?.restricted) {
            setEnvTenantAccess(accessRes.data.data);
          }
        } catch {
          // Ignore access fetch failure
        }
      }
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [refreshModules]);

  useEffect(() => {
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token, fetchUser]);

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    setModulesLoaded(false);
    setToken(data.data.token);
    setUser(data.data.user);
    const loadedModules = await refreshModules();
    return {
      ...data.data,
      dbModules: Array.isArray(loadedModules) ? loadedModules : [],
    };
  };

  const register = async (formData) => {
    const { data } = await authAPI.register(formData);
    localStorage.setItem('token', data.data.token);
    localStorage.setItem('user', JSON.stringify(data.data.user));
    setToken(data.data.token);
    setUser(data.data.user);
    return data.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('previewTenant');
    sessionStorage.removeItem('previewTenantId');
    setToken(null);
    setUser(null);
    setPreviewTenant(null);
    setDbModules([]);
    setModulesLoaded(false);
  };

  const updateUser = (updatedUser) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedUser };
      localStorage.setItem('user', JSON.stringify(merged));
      return merged;
    });
  };

  const startTenantPreview = useCallback((tenant) => {
    if (!tenant?._id) return;
    const summary = {
      _id: tenant._id,
      name: tenant.name,
      allowedModules: Array.isArray(tenant.allowedModules) ? tenant.allowedModules : [],
    };
    sessionStorage.setItem('previewTenant', JSON.stringify(summary));
    sessionStorage.setItem('previewTenantId', tenant._id);
    setPreviewTenant(summary);
  }, []);

  const stopTenantPreview = useCallback(() => {
    sessionStorage.removeItem('previewTenant');
    sessionStorage.removeItem('previewTenantId');
    setPreviewTenant(null);
  }, []);

  // Determine effective allowedModules: null means unrestricted full admin access
  const allowedModules = useMemo(() => {
    if (previewTenant) {
      return Array.isArray(previewTenant.allowedModules) ? previewTenant.allowedModules : [];
    }
    if (user?.tenantAccess?.restricted) {
      return Array.isArray(user.tenantAccess.allowedModules) ? user.tenantAccess.allowedModules : [];
    }
    if (Array.isArray(user?.allowedModules)) {
      return user.allowedModules;
    }
    if (envTenantAccess?.restricted) {
      return Array.isArray(envTenantAccess.allowedModules) ? envTenantAccess.allowedModules : [];
    }
    return null;
  }, [previewTenant, user, envTenantAccess]);

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const isSuperAdmin = user?.role === 'super_admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        updateUser,
        refreshUser: fetchUser,
        dbModules,
        modulesLoaded,
        refreshModules,
        allowedModules,
        previewTenant,
        startTenantPreview,
        stopTenantPreview,
        isAuthenticated: !!token && !!user,
        isAdmin,
        isSuperAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
