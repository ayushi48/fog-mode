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

export async function currentUser() {
  try {
    const u = await getCurrentUser();
    const attrs = await fetchUserAttributes();
    return { sub: u.userId, email: attrs.email, name: attrs.name || attrs.email?.split('@')[0] };
  } catch {
    return null;
  }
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
  const r = await signIn({ username: email.trim().toLowerCase(), password });
  if (!r.isSignedIn) throw new Error(`Login needs another step: ${r.nextStep?.signInStep}`);
  return currentUser();
}

export async function signup(name, email, password) {
  const r = await signUp({ username: email.trim().toLowerCase(), password, options: { userAttributes: { email: email.trim().toLowerCase(), name } } });
  if (!r.isSignUpComplete && r.nextStep?.signUpStep === 'CONFIRM_SIGN_UP') {
    throw new Error('Check your email for a confirmation code, then log in.');
  }
  return login(email, password);
}

export async function loginGoogle() {
  await signInWithRedirect({ provider: 'Google' });
}

export async function logout() {
  await signOut();
}

export function onAuthChange(cb) {
  return Hub.listen('auth', ({ payload }) => {
    if (payload.event === 'signInWithRedirect') cb();
    if (payload.event === 'signInWithRedirect_failure') cb('Google login failed. Please try again.');
    if (payload.event === 'signedOut') cb();
  });
}
