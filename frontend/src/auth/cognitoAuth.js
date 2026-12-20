// AWS mode: Amazon Cognito user pool (email/password + Google via Hosted UI).
import { Amplify } from 'aws-amplify';
import { signIn, signUp, signOut, getCurrentUser, fetchAuthSession, fetchUserAttributes, signInWithRedirect } from 'aws-amplify/auth';
import { Hub } from 'aws-amplify/utils';
import 'aws-amplify/auth/enable-oauth-listener';
import { env } from '../lib/env.js';

const origin = window.location.origin + '/';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: env.userPoolId,
      userPoolClientId: env.clientId,
      loginWith: {
        email: true,
        ...(env.cognitoDomain
          ? {
              oauth: {
                domain: env.cognitoDomain,
                scopes: ['openid', 'email', 'profile'],
                redirectSignIn: [origin],
                redirectSignOut: [origin],
                responseType: 'code',
                providers: env.googleEnabled ? ['Google'] : [],
              },
            }
          : {}),
      },
    },
  },
});

export const googleAvailable = env.googleEnabled && Boolean(env.cognitoDomain);

// Name and email come from the ID token. (Google logins get tokens without the
// scope that fetchUserAttributes needs, so that call failed and the app thought
// nobody was logged in.) fetchUserAttributes is only a fallback.
export async function currentUser() {
  try {
    const u = await getCurrentUser();
    const claims = (await fetchAuthSession()).tokens?.idToken?.payload || {};
    let { email, name } = claims;
    if (!email) {
      try { ({ email, name } = await fetchUserAttributes()); } catch { /* keep token values */ }
    }
    return { sub: u.userId, email, name: name || email?.split('@')[0] || 'Traveller' };
  } catch {
    return null;
  }
}

function coded(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

export async function getToken() {
  try {
    const s = await fetchAuthSession();
    return s.tokens?.idToken?.toString() || null; // API Gateway checks the ID token
  } catch {
    return null;
  }
}

export async function login(email, password) {
  try {
    await signOut();
  } catch {
    /* not signed in */
  }
  let r;
  try {
    r = await signIn({ username: email.trim().toLowerCase(), password });
  } catch (e) {
    if (e.name === 'UserNotFoundException') throw coded('not_registered');
    if (e.name === 'NotAuthorizedException') throw coded('wrong_password');
    throw e;
  }
  if (!r.isSignedIn) throw new Error(`Login needs another step: ${r.nextStep?.signInStep}`);
  return currentUser();
}

export async function signup(name, email, password) {
  let r;
  try {
    r = await signUp({ username: email.trim().toLowerCase(), password, options: { userAttributes: { email: email.trim().toLowerCase(), name } } });
  } catch (e) {
    if (e.name === 'UsernameExistsException') throw coded('already_registered');
    throw e;
  }
  if (!r.isSignUpComplete && r.nextStep?.signUpStep === 'CONFIRM_SIGN_UP') {
    throw new Error('Check your email for a confirmation code, then log in.');
  }
  return login(email, password);
}

// Returns 'already' when someone is still logged in (then there is no redirect).
export async function loginGoogle() {
  try {
    // Google sends people back to the home page; this note tells the app to
    // open the dashboard once the login has finished (see AfterLogin in App.jsx).
    try { sessionStorage.setItem('fm-after-login', '/app'); } catch { /* ignore */ }
    await signInWithRedirect({ provider: 'Google' });
    return 'redirect';
  } catch (e) {
    if (e.name === 'UserAlreadyAuthenticatedException') return 'already';
    throw e;
  }
}

export async function logout() {
  await signOut();
}

export function onAuthChange(cb) {
  return Hub.listen('auth', ({ payload }) => {
    if (payload.event === 'signInWithRedirect') cb();
    if (payload.event === 'signInWithRedirect_failure') {
      console.warn('Google login failed:', payload.data?.error || payload.data);
      try { sessionStorage.removeItem('fm-after-login'); } catch { /* ignore */ }
      cb('Google login failed. Please try again.');
    }
    if (payload.event === 'signedOut') cb();
  });
}
