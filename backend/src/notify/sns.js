// Amazon SNS notifier.
// Email: one topic, each email subscribes with a filter policy, so it only
//        gets its own alerts. AWS sends a "Confirm subscription" email first.
// SMS:   direct publish to a phone number (E.164, e.g. +919876543210).
//        New AWS accounts are in the SMS sandbox: verify numbers first.
import { SNSClient, PublishCommand, SubscribeCommand, ListSubscriptionsByTopicCommand } from '@aws-sdk/client-sns';
import { config } from '../config.js';

const sns = new SNSClient({});
const asciiSubject = (s) => s.replace(/[^\x20-\x7E]/g, '').slice(0, 99) || 'Fog Mode alert';

export default {
  async ensureEmail(email) {
    if (!config.topicArn || !email) return { status: 'skipped' };
    let NextToken;
    do {
      const r = await sns.send(new ListSubscriptionsByTopicCommand({ TopicArn: config.topicArn, NextToken }));
      const found = (r.Subscriptions || []).find((s) => s.Protocol === 'email' && s.Endpoint?.toLowerCase() === email.toLowerCase());
      if (found) return { status: found.SubscriptionArn === 'PendingConfirmation' ? 'pending' : 'confirmed' };
      NextToken = r.NextToken;
    } while (NextToken);
    await sns.send(new SubscribeCommand({
      TopicArn: config.topicArn,
      Protocol: 'email',
      Endpoint: email,
      Attributes: { FilterPolicy: JSON.stringify({ recipient: [email.toLowerCase()] }) },
    }));
    return { status: 'pending' };
  },
  async send({ email, phone, subject, text }) {
    const sent = [];
    if (email && config.topicArn) {
      try {
        await sns.send(new PublishCommand({
          TopicArn: config.topicArn,
          Subject: asciiSubject(subject),
          Message: text,
          MessageAttributes: { recipient: { DataType: 'String', StringValue: email.toLowerCase() } },
        }));
        sent.push('email');
      } catch (e) {
        console.error('[sns] email failed', e.message);
      }
    }
    if (phone) {
      try {
        await sns.send(new PublishCommand({ PhoneNumber: phone, Message: `${subject}: ${text}`.slice(0, 600) }));
        sent.push('sms');
      } catch (e) {
        console.error('[sns] sms failed', e.message);
      }
    }
    return sent;
  },
};
