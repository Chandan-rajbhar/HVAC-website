import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const AuthContext = createContext();

export const ROLE_CONFIG = {
  customer: {
    label: 'Customer',
    homeRoute: '/buyers',
    allowedNavPaths: ['/', '/buyers', '/reservations', '/manage-contractor', '/my-system', '/help'],
    defaultCredentials: {
      name: 'Sarah Jenkins',
      email: 'customer@notechhvac.com',
      password: 'customer123',
    },
  },
  contractor: {
    label: 'Contractor',
    homeRoute: '/contractor',
    allowedNavPaths: ['/', '/contractor', '/contractor/jobs', '/contractor/schedule', '/reservations', '/manage-contractor', '/authorization', '/compliance', '/local-mechanical', '/help'],
    defaultCredentials: {
      name: 'David Vance',
      email: 'contractor@notechhvac.com',
      password: 'contractor123',
    },
  },
  investor: {
    label: 'Investor',
    homeRoute: '/investor',
    allowedNavPaths: ['/', '/investor', '/help'],
    defaultCredentials: {
      name: 'Marcus Sterling',
      email: 'investor@notechhvac.com',
      password: 'investor123',
    },
  },
};

const STORAGE_USER_KEY = 'notech_auth_user';
const STORAGE_LOCAL_USERS_KEY = 'notech_local_users';
const ALLOWED_ROLES = ['customer', 'contractor', 'investor'];

const DB_ROLE_MAP = {
  customer: 'Customer',
  contractor: 'Contractor',
  investor: 'Investor',
};

function normalizeRole(role) {
  const clean = (role || '').toString().trim().toLowerCase();
  return ALLOWED_ROLES.includes(clean) ? clean : 'customer';
}

function toDbRole(role) {
  return DB_ROLE_MAP[normalizeRole(role)] || 'Customer';
}

function findDemoAccount(email, password) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  for (const [role, config] of Object.entries(ROLE_CONFIG)) {
    const creds = config.defaultCredentials;
    if (creds.email.toLowerCase() === normalizedEmail && creds.password === password) {
      return { role, ...creds };
    }
  }
  return null;
}

function getLocalUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_LOCAL_USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveLocalUser(record) {
  try {
    const users = getLocalUsers();
    const filtered = users.filter((u) => u.email.toLowerCase() !== record.email.toLowerCase());
    localStorage.setItem(STORAGE_LOCAL_USERS_KEY, JSON.stringify([...filtered, record]));
  } catch {
    // ignore storage errors
  }
}

async function upsertUserAndRoleTables(
  sbUser,
  { name, role, avatarUrl = null, existingUserRow = null }
) {
  if (!supabase || !sbUser?.id) return;
  const normalized = normalizeRole(role);
  const dbRole = toDbRole(normalized);
  const now = new Date().toISOString();

  try {
    if (existingUserRow) {
      await supabase
        .from('users')
        .update({
          full_name: name,
          avatar_url: avatarUrl,
          last_login: now,
          updated_at: now,
        })
        .eq('id', sbUser.id);
    } else {
      await supabase.from('users').upsert({
        id: sbUser.id,
        email: sbUser.email,
        full_name: name,
        role: dbRole,
        avatar_url: avatarUrl,
        status: 'Active',
        last_login: now,
        updated_at: now,
      });
    }
  } catch {
    // ignore RLS / schema errors gracefully
  }

  // Ensure corresponding role table record exists for Admin Dashboard
  try {
    if (normalized === 'customer') {
      const { data: existing } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', sbUser.id)
        .maybeSingle();
      if (!existing) {
        const code = `CUST-${sbUser.id.replace(/-/g, '').slice(0, 6).toUpperCase()}`;
        await supabase.from('customers').insert({
          user_id: sbUser.id,
          customer_code: code,
          information_source: 'Homeowner',
          installation_environment: 'Closet',
        });
      }
    } else if (normalized === 'contractor') {
      const { data: existing } = await supabase
        .from('contractors')
        .select('id')
        .eq('user_id', sbUser.id)
        .maybeSingle();
      if (!existing) {
        await supabase.from('contractors').insert({
          user_id: sbUser.id,
        });
      }
    } else if (normalized === 'investor') {
      const { data: existing } = await supabase
        .from('investors')
        .select('id')
        .eq('user_id', sbUser.id)
        .maybeSingle();
      if (!existing) {
        await supabase.from('investors').insert({
          user_id: sbUser.id,
        });
      }
    }
  } catch {
    // optional role table insert
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);
  const [authToast, setAuthToast] = useState(null);

  useEffect(() => {
    if (!authToast) return undefined;
    const timer = setTimeout(() => setAuthToast(null), 4500);
    return () => clearTimeout(timer);
  }, [authToast]);

  const dismissAuthToast = useCallback(() => {
    setAuthToast(null);
  }, []);

  const persistUser = useCallback((nextUser) => {
    setUser(nextUser);
    try {
      if (nextUser) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nextUser));
      } else {
        localStorage.removeItem(STORAGE_USER_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const syncSupabaseUser = useCallback(
    async (sbUser, fallbackRole) => {
      if (!sbUser) {
        persistUser(null);
        return null;
      }

      const meta = sbUser.user_metadata || {};
      let userRow = null;

      if (supabase) {
        try {
          const { data } = await supabase
            .from('users')
            .select('full_name, role, status, avatar_url')
            .eq('id', sbUser.id)
            .maybeSingle();
          userRow = data;
        } catch {
          // fallback to auth metadata
        }
      }

      const rawRole = String(userRow?.role || meta.role || '').trim().toLowerCase();
      if (rawRole && !ALLOWED_ROLES.includes(rawRole)) {
        await supabase?.auth?.signOut().catch(() => {});
        persistUser(null);
        return {
          __blocked: true,
          error: 'Access denied. Only Customer, Contractor, and Investor accounts can sign in here.',
        };
      }

      if (userRow?.status && userRow.status !== 'Active') {
        await supabase?.auth?.signOut().catch(() => {});
        persistUser(null);
        return {
          __blocked: true,
          error: 'Your account is inactive or suspended. Please contact support.',
        };
      }

      const resolvedRole = normalizeRole(
        userRow?.role ||
          meta.role ||
          fallbackRole ||
          (sbUser.email?.includes('contractor')
            ? 'contractor'
            : sbUser.email?.includes('investor')
              ? 'investor'
              : 'customer')
      );

      const name =
        userRow?.full_name ||
        meta.full_name ||
        ROLE_CONFIG[resolvedRole]?.defaultCredentials?.name ||
        sbUser.email?.split('@')[0] ||
        'User';

      const avatarUrl = userRow?.avatar_url || meta.avatar_url || null;

      // Keep public.users and role table synced without overwriting existing role
      await upsertUserAndRoleTables(sbUser, {
        name,
        role: resolvedRole,
        avatarUrl,
        existingUserRow: userRow,
      });

      const mappedUser = {
        id: sbUser.id,
        name,
        email: sbUser.email,
        role: resolvedRole,
        avatar: avatarUrl,
        provider: 'supabase',
      };

      persistUser(mappedUser);
      return mappedUser;
    },
    [persistUser]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return undefined;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        if (data?.session?.user) {
          await syncSupabaseUser(data.session.user);
        } else {
          try {
            const raw = localStorage.getItem(STORAGE_USER_KEY);
            const cached = raw ? JSON.parse(raw) : null;
            if (cached?.provider === 'supabase') {
              persistUser(null);
            }
          } catch {
            // ignore storage errors
          }
        }
        setAuthLoading(false);
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        persistUser(null);
      } else if (session?.user) {
        await syncSupabaseUser(session.user);
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [persistUser, syncSupabaseUser]);

  const executeLogin = async ({ email, password = '', role, name }) => {
    const cleanEmail = (email || '').trim();
    const demoMatch = findDemoAccount(cleanEmail, password);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (!error && data?.user) {
        const synced = await syncSupabaseUser(data.user, role);
        if (synced?.__blocked) {
          return { ok: false, error: synced.error };
        }
        return { ok: true, user: synced };
      }

      // If using one of the built-in role credentials and it isn't in Supabase yet, auto-register or fallback cleanly
      if (demoMatch) {
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: demoMatch.email,
          password: demoMatch.password,
          options: {
            data: {
              full_name: demoMatch.name,
              role: toDbRole(demoMatch.role),
            },
          },
        });

        if (!signUpError && signUpData?.user && signUpData?.session) {
          const synced = await syncSupabaseUser(signUpData.user, demoMatch.role);
          return { ok: true, user: synced };
        }

        // Local demo session fallback if Supabase email confirmation blocks immediate session
        const fallbackUser = {
          name: demoMatch.name,
          email: demoMatch.email,
          role: demoMatch.role,
          avatar: null,
          provider: 'demo-fallback',
        };
        persistUser(fallbackUser);
        return { ok: true, user: fallbackUser };
      }

      return { ok: false, error: error?.message || 'Invalid email or password.' };
    }

    // Local / Offline mode
    if (demoMatch) {
      const nextUser = {
        name: demoMatch.name,
        email: demoMatch.email,
        role: demoMatch.role,
        avatar: null,
        provider: 'local',
      };
      persistUser(nextUser);
      return { ok: true, user: nextUser };
    }

    const localUsers = getLocalUsers();
    const localMatch = localUsers.find(
      (u) => u.email.toLowerCase() === cleanEmail.toLowerCase()
    );

    if (localMatch) {
      if (localMatch.password !== password) {
        return { ok: false, error: 'Incorrect password for this account.' };
      }
      const nextUser = {
        name: localMatch.name,
        email: localMatch.email,
        role: localMatch.role || role,
        avatar: null,
        provider: 'local',
      };
      persistUser(nextUser);
      return { ok: true, user: nextUser };
    }

    const demoEmailExists = Object.values(ROLE_CONFIG).some(
      (cfg) => cfg.defaultCredentials.email.toLowerCase() === cleanEmail.toLowerCase()
    );
    if (demoEmailExists) {
      return { ok: false, error: 'Incorrect password for this portal account.' };
    }

    const cleanName = name?.trim() || cleanEmail.split('@')[0] || 'User';
    const nextUser = {
      name: cleanName,
      email: cleanEmail,
      role: normalizeRole(role),
      avatar: null,
      provider: 'local',
    };
    persistUser(nextUser);
    return { ok: true, user: nextUser };
  };

  const login = async (params) => {
    const result = await executeLogin(params);
    if (result?.ok && result?.user) {
      setAuthToast({
        id: Date.now(),
        name: result.user.name || result.user.email?.split('@')[0] || 'User',
        role: result.user.role || 'customer',
        email: result.user.email || '',
      });
    }
    return result;
  };

  const signup = async ({ name, email, password = '', role: rawRole = 'customer' }) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const role = normalizeRole(rawRole);
    const dbRole = toDbRole(role);

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            role: dbRole,
          },
        },
      });

      if (error) {
        return { ok: false, error: error.message };
      }

      if (data?.user) {
        await upsertUserAndRoleTables(data.user, {
          name: cleanName,
          role,
        });
      }

      if (data?.session && data?.user) {
        const synced = await syncSupabaseUser(data.user, role);
        return { ok: true, user: synced };
      }

      return {
        ok: true,
        requiresEmailVerification: true,
        message: 'Account created! Please check your email to confirm your account, then sign in.',
      };
    }

    const nextUser = {
      name: cleanName,
      email: cleanEmail,
      role,
      avatar: null,
      provider: 'local',
    };
    saveLocalUser({ ...nextUser, password });
    persistUser(nextUser);
    return { ok: true, user: nextUser };
  };

  const updateProfile = async (updates) => {
    setUser((prev) => {
      if (!prev) return prev;
      const nextUser = { ...prev, ...updates };
      try {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nextUser));
      } catch {
        // ignore
      }
      return nextUser;
    });

    if (isSupabaseConfigured && supabase && user?.id) {
      const nextRole = normalizeRole(updates.role ?? user.role);
      const nextName = updates.name ?? user.name;
      const nextAvatar = updates.avatar ?? user.avatar;
      try {
        await supabase.auth.updateUser({
          data: {
            full_name: nextName,
            role: toDbRole(nextRole),
          },
        });
        await supabase.from('users').upsert({
          id: user.id,
          email: updates.email ?? user.email,
          full_name: nextName,
          role: toDbRole(nextRole),
          avatar_url: nextAvatar,
          updated_at: new Date().toISOString(),
        });
      } catch {
        // ignore optional sync errors
      }
    }
  };

  const changePassword = async ({ currentPassword = '', newPassword }) => {
    const cleanNew = (newPassword || '').trim();
    if (cleanNew.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters long.' };
    }

    if (isSupabaseConfigured && supabase && user?.email) {
      try {
        let { data: sessionData } = await supabase.auth.getSession();

        if (currentPassword) {
          const { data: verifyData, error: verifyErr } = await supabase.auth.signInWithPassword({
            email: user.email,
            password: currentPassword,
          });
          if (verifyErr) {
            return { ok: false, error: 'Current password is incorrect.' };
          }
          if (verifyData?.session) {
            sessionData = { session: verifyData.session };
          }
        }

        if (!sessionData?.session) {
          return {
            ok: false,
            error: 'No active database session found. Please enter your current password or sign in again.',
          };
        }

        const { error: updateErr } = await supabase.auth.updateUser({
          password: cleanNew,
        });
        if (updateErr) {
          return { ok: false, error: updateErr.message || 'Failed to update password.' };
        }

        if (user?.id) {
          await supabase
            .from('users')
            .update({ updated_at: new Date().toISOString() })
            .eq('id', user.id);
        }

        return { ok: true };
      } catch (err) {
        return { ok: false, error: err?.message || 'Unable to update password right now.' };
      }
    }

    // Local / Offline fallback
    if (user?.email) {
      const localUsers = getLocalUsers();
      const existing = localUsers.find(
        (u) => u.email.toLowerCase() === user.email.toLowerCase()
      );
      if (existing && currentPassword && existing.password !== currentPassword) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
      saveLocalUser({
        name: user.name || user.email.split('@')[0],
        email: user.email,
        role: user.role || 'customer',
        password: cleanNew,
      });
      return { ok: true };
    }

    return { ok: false, error: 'Please sign in to change your password.' };
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // ignore signOut errors
      }
    }
    persistUser(null);
    setAuthToast(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isSupabaseConfigured,
        authToast,
        dismissAuthToast,
        login,
        signup,
        updateProfile,
        changePassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
