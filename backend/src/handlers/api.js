// AWS Lambda behind API Gateway (HTTP API). Cognito JWT is checked by API Gateway.
import { handleRequest } from '../http/routes.js';

export const handler = async (event) => {
  const method = event.requestContext?.http?.method || 'GET';
  const path = event.rawPath || '/';
  let body = null;
  if (event.body) {
    const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
    try {
      body = JSON.parse(raw);
    } catch {
      body = null;
    }
  }
  const c = event.requestContext?.authorizer?.jwt?.claims;
  const user = c ? { sub: c.sub, email: String(c.email || '').toLowerCase(), name: c.name || c['cognito:username'] } : null;

  const res = await handleRequest({ method, path, body, user, query: event.queryStringParameters || {} });
  return {
    statusCode: res.status,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(res.body),
  };
};
