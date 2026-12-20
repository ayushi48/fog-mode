// All settings come from environment variables.
// Local mode needs none of them; AWS mode gets them from template.yaml.
export const config = {
  store: process.env.STORE || 'memory', // 'memory' (local) | 'dynamo' (AWS)
  notifier: process.env.NOTIFIER || 'local', // 'local' (console) | 'sns' (AWS)
  tableName: process.env.TABLE_NAME || 'FogMode',
  topicArn: process.env.TOPIC_ARN || '',
  demoEmail: (process.env.DEMO_EMAIL || 'demo@fogmode.app').toLowerCase(),
  demoPassword: process.env.DEMO_PASSWORD || 'FogDemo@2026',
  bedrockModelId: process.env.BEDROCK_MODEL_ID || '',
  railRadarKey: process.env.RAILRADAR_API_KEY || '', // optional: real train delays from railradar.in (empty = sample feed)
  liveWeather: process.env.LIVE_WEATHER !== 'off', // real fog forecast from Open-Meteo (set LIVE_WEATHER=off to use the sample forecast)
  jwtSecret: process.env.JWT_SECRET || 'fog-mode-local-dev-secret-change-me',
  port: Number(process.env.PORT || 4000),
  localTickSeconds: Number(process.env.LOCAL_TICK_SECONDS || 30),
};
