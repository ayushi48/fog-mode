export const env = {
  authMode: import.meta.env.VITE_AUTH_MODE || 'local',
  apiUrl: (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, ''),
  userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID,
  clientId: import.meta.env.VITE_COGNITO_CLIENT_ID,
  cognitoDomain: import.meta.env.VITE_COGNITO_DOMAIN,
  googleEnabled: import.meta.env.VITE_GOOGLE_ENABLED === 'true',
  demoEmail: import.meta.env.VITE_DEMO_EMAIL || 'demo@fogmode.app',
  demoPassword: import.meta.env.VITE_DEMO_PASSWORD || 'FogDemo@2026',
};
