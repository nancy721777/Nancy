/* PackCheck AI — Supabase-backed authentication and scan storage.
   Public anon/publishable key only. Row-level security enforces per-user access. */
(function () {
  const SUPABASE_URL = 'https://yqmisxeakznueonknzzb.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_-Fim_jXRnS7bwOviytPxmQ_l4RNPWAE';
  if (!window.supabase || !window.supabase.createClient) {
    console.error('[PackCheck] Supabase client failed to load.');
    return;
  }
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.packcheckSupabase = client;
  // Ignore any legacy demo persona cached by the pre-Supabase build.
  state.user = null;
  let currentAuthUser = null;
  let profileRole = 'officer';
  const knownScanIds = new Set();

  function toast(message, type) {
    if (typeof window.showToast === 'function') window.showToast(message, type || 'info');
    else console.info('[PackCheck]', message);
  }

  async function loadProfile(user) {
    const { data, error } = await client.from('profiles').select('name,email,role').eq('id', user.id).maybeSingle();
    if (error) throw error;
    if (!data) {
      const name = user.user_metadata && user.user_metadata.name ? user.user_metadata.name : (user.email || 'Field Officer').split('@')[0];
      const created = await client.from('profiles').insert({ id: user.id, name, email: user.email, role: 'officer' }).select('name,email,role').single();
      if (created.error) throw created.error;
      return created.data;
    }
    return data;
  }

  async function loadScans(user) {
    const { data, error } = await client.from('user_scans').select('scan_id,report,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(200);
    if (error) throw error;
    knownScanIds.clear();
    state.scans = (data || []).map(row => {
      if (row.scan_id) knownScanIds.add(row.scan_id);
      return row.report || {};
    });
    localStorage.setItem('packcheck-scans', JSON.stringify(state.scans));
  }

  async function saveLatestScan() {
    if (!currentAuthUser || !Array.isArray(state.scans) || !state.scans.length) return;
    const report = state.scans[0];
    if (!report || !report.id || knownScanIds.has(String(report.id))) return;
    const { error } = await client.from('user_scans').insert({
      user_id: currentAuthUser.id,
      scan_id: String(report.id),
      report
    });
    if (error) {
      console.error('[PackCheck] Scan save failed:', error);
      toast('Scan completed, but cloud save failed. Check connection and try again.', 'error');
      return;
    }
    knownScanIds.add(String(report.id));
  }

  // Never trust localStorage as proof of authentication or as a source of role.
  window.ensureAuth = function (requiredRole) {
    if (!currentAuthUser) {
      state.user = null;
      window.location.hash = '#/login';
      return;
    }
    if (requiredRole === 'admin' && profileRole !== 'admin') {
      toast('This account does not have administrator permission.', 'error');
      window.location.hash = '#/dashboard';
      return;
    }
    state.user = {
      id: currentAuthUser.id,
      email: currentAuthUser.email,
      name: state.user && state.user.name ? state.user.name : (currentAuthUser.email || 'Field Officer').split('@')[0],
      role: profileRole
    };
  };

  // Replace the old demo/localStorage login with real Supabase password auth.
  window.loginAs = async function () {
    toast('Use your registered department email and password to sign in.', 'warning');
  };

  document.addEventListener('submit', async function (event) {
    if (!event.target || event.target.id !== 'login-form') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const email = document.getElementById('login-email')?.value.trim();
    const password = document.getElementById('login-password')?.value;
    const submit = event.target.querySelector('button[type="submit"]');
    if (!email || !password) return;
    if (submit) { submit.disabled = true; submit.textContent = 'Signing in…'; }
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (submit) { submit.disabled = false; submit.textContent = 'Continue'; }
    if (error) {
      toast(/invalid login credentials/i.test(error.message || '') ? 'Account not found yet. Use “Create officer account” below, then confirm your email if prompted.' : (error.message || 'Sign in failed. Check your email and password.'), 'error');
      return;
    }
    currentAuthUser = data.user;
    try {
      const profile = await loadProfile(data.user);
      profileRole = profile.role || 'officer';
      state.user = { id: data.user.id, email: data.user.email, name: profile.name || data.user.email, role: profileRole };
      await loadScans(data.user);
      toast('Signed in successfully.', 'success');
      window.location.hash = '#/dashboard';
    } catch (err) {
      console.error('[PackCheck] Profile load failed:', err);
      toast('Signed in, but profile could not be loaded. Contact the administrator.', 'error');
      await client.auth.signOut();
    }
  }, true);

  // Demo buttons cannot create a fake authenticated or administrator session.
  document.addEventListener('click', function (event) {
    const demo = event.target.closest('#btn-demo-officer,#btn-demo-admin,#btn-demo-mode');
    if (!demo) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toast('Demo sign-in is disabled on the connected production database. Use a registered account.', 'warning');
  }, true);

  document.addEventListener('click', function (event) {
    if (!event.target.closest('#logout-btn')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    client.auth.signOut().then(() => {
      currentAuthUser = null;
      profileRole = 'officer';
      state.user = null;
      localStorage.removeItem('packcheck-user');
      window.location.hash = '#/';
      toast('You have been signed out.', 'success');
    }).catch(err => toast(err.message, 'error'));
  }, true);


  // Offer self-service officer registration using the same email/password fields.
  function mountRegistration() {
    const form = document.getElementById('login-form');
    if (!form || document.getElementById('btn-create-account')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'btn-create-account';
    button.className = 'sl-btn sl-btn--ghost';
    button.style.cssText = 'width:min(100%,480px);margin:14px auto 0;display:flex;justify-content:center;min-height:48px;border:1px solid rgba(96,165,250,.5);background:rgba(37,99,235,.12);color:#bfdbfe';
    button.textContent = 'New here? Create officer account';
    form.insertAdjacentElement('afterend', button);
    button.addEventListener('click', async () => {
      const email = document.getElementById('login-email')?.value.trim();
      const password = document.getElementById('login-password')?.value;
      if (!email || !password || password.length < 8) {
        toast('Enter your email and a password with at least 8 characters.', 'warning');
        return;
      }
      button.disabled = true;
      button.textContent = 'Creating account…';
      const name = email.split('@')[0];
      const { data, error } = await client.auth.signUp({
        email, password, options: { data: { name } }
      });
      button.disabled = false;
      button.textContent = 'New here? Create officer account';
      if (error) {
        toast(error.message || 'Account creation failed.', 'error');
        return;
      }
      if (data.session && data.user) {
        currentAuthUser = data.user;
        try {
          const profile = await loadProfile(data.user);
          profileRole = profile.role || 'officer';
          state.user = { id: data.user.id, email: data.user.email, name: profile.name || name, role: profileRole };
          await loadScans(data.user);
          toast('Officer account created and signed in.', 'success');
          window.location.hash = '#/dashboard';
        } catch (err) {
          toast('Account created, but profile setup failed: ' + err.message, 'error');
        }
      } else {
        toast('Account created. Check your email to confirm it, then sign in.', 'success');
      }
    });
  }
  const registrationObserver = new MutationObserver(mountRegistration);
  registrationObserver.observe(document.documentElement, { childList: true, subtree: true });
  mountRegistration();

  // Capture scan persistence writes made by the existing scanner without changing its UI.
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    originalSetItem.call(this, key, value);
    if (key === 'packcheck-scans' && currentAuthUser) {
      Promise.resolve().then(saveLatestScan);
    }
  };

  client.auth.onAuthStateChange(async (_event, session) => {
    currentAuthUser = session && session.user ? session.user : null;
    if (!currentAuthUser) {
      state.user = null;
      profileRole = 'officer';
      return;
    }
    try {
      const profile = await loadProfile(currentAuthUser);
      profileRole = profile.role || 'officer';
      state.user = { id: currentAuthUser.id, email: currentAuthUser.email, name: profile.name || currentAuthUser.email, role: profileRole };
      await loadScans(currentAuthUser);
      const route = (window.location.hash || '').replace(/^#\/?/, '/');
      if (route === '/login' || route === '/' || !route) window.location.hash = '#/dashboard';
      else if (typeof window.handleRoute === 'function') window.handleRoute();
    } catch (error) {
      console.error('[PackCheck] Auth bootstrap failed:', error);
      toast('Could not load your account profile or scans.', 'error');
    }
  });

  // Existing code attempted to fetch a public .env file. Never do that.
  window.loadEnvFile = async function () {
    state.geminiApiKey = '';
    state.geminiApiKey2 = '';
    state.geminiApiKeys = [];
    state.openRouterApiKey = '';
  };
})();
