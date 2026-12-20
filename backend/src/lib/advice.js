// "What should I do?" helper.
// Uses Amazon Bedrock if BEDROCK_MODEL_ID is set, else simple rules.
import { config } from '../config.js';
import { ruleAdvice } from './messages.js';
import { fmtIST } from './time.js';
import { stationName } from '../data/stations.js';

export async function getAdvice(ctx, question, lang = 'en') {
  const fallback = ruleAdvice(ctx, lang);
  if (!config.bedrockModelId) return { answer: fallback, source: 'rules' };

  try {
    const { BedrockRuntimeClient, ConverseCommand } = await import('@aws-sdk/client-bedrock-runtime');
    const client = new BedrockRuntimeClient({});
    const { trip, ev, next } = ctx;
    const facts = {
      train1: `${trip.leg1.trainNo} ${trip.leg1.trainName || ''}`.trim(),
      train2: `${trip.leg2.trainNo} ${trip.leg2.trainName || ''}`.trim(),
      changeStation: stationName(trip.leg1.to),
      destination: stationName(trip.leg2.to),
      status: ev.level,
      train1DelayMin: ev.observedDelay,
      projectedDelayMin: ev.projectedDelay,
      delayTrend: ev.trend,
      liveDataAgeMin: ev.ageMin,
      confidencePercent: ev.confidence,
      train1ExpectedArrival: fmtIST(ev.expectedArr),
      train2Departure: fmtIST(trip.leg2.schedDep),
      train2Platform: trip.feeds?.leg2?.platform,
      minutesBetweenTrains: ev.gapMin,
      minutesNeededToChange: ev.transfer.min,
      nextOption: next ? `${next.no} ${next.name} at ${fmtIST(next.dep)}, platform ${next.platform}` : 'none tonight',
    };
    const system = `You are Fog Mode, a calm train travel helper in India during winter fog. Answer in ${lang === 'hi' ? 'simple Hindi' : 'simple English'}. Use at most 3 short sentences. Only use the facts given. Give one clear action.`;
    const res = await client.send(new ConverseCommand({
      modelId: config.bedrockModelId,
      system: [{ text: system }],
      messages: [{ role: 'user', content: [{ text: `Facts: ${JSON.stringify(facts)}\n\nQuestion: ${question || 'What should I do?'}` }] }],
      inferenceConfig: { maxTokens: 300, temperature: 0.3 },
    }));
    const text = res.output?.message?.content?.map((c) => c.text).join(' ').trim();
    return text ? { answer: text, source: 'bedrock' } : { answer: fallback, source: 'rules' };
  } catch (err) {
    console.warn('[advice] Bedrock failed, using rules:', err.message);
    return { answer: fallback, source: 'rules' };
  }
}
