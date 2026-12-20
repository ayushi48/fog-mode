// Creates the demo login in your Cognito user pool (run once after `sam deploy`).
// Usage (Windows CMD):
//   set USER_POOL_ID=ap-south-1_XXXX && set AWS_REGION=ap-south-1 && npm run seed:aws-demo
import { CognitoIdentityProviderClient, AdminCreateUserCommand, AdminSetUserPasswordCommand } from '@aws-sdk/client-cognito-identity-provider';

const UserPoolId = process.env.USER_POOL_ID?.trim();
const email = (process.env.DEMO_EMAIL || 'demo@fogmode.app').trim();
const password = (process.env.DEMO_PASSWORD || 'FogDemo@2026').trim();
if (!UserPoolId) {
  console.error('Set USER_POOL_ID first (see the sam deploy outputs).');
  process.exit(1);
}

const c = new CognitoIdentityProviderClient({});
try {
  await c.send(new AdminCreateUserCommand({
    UserPoolId,
    Username: email,
    MessageAction: 'SUPPRESS',
    UserAttributes: [
      { Name: 'email', Value: email },
      { Name: 'email_verified', Value: 'true' },
      { Name: 'name', Value: 'Riya (Demo)' },
    ],
  }));
  console.log('Created demo user', email);
} catch (e) {
  if (e.name === 'UsernameExistsException') console.log('Demo user already exists, updating password');
  else throw e;
}
await c.send(new AdminSetUserPasswordCommand({ UserPoolId, Username: email, Password: password, Permanent: true }));
console.log(`Done. Demo login: ${email} / ${password}`);
