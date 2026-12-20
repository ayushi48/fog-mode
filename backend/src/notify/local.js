// Local notifier: prints alerts in the terminal instead of sending them.
export default {
  async ensureEmail(email) {
    console.log(`[notify:local] (would subscribe ${email} to SNS)`);
    return { status: 'local' };
  },
  async send({ email, phone, subject, text }) {
    const to = [email && `email:${email}`, phone && `sms:${phone}`].filter(Boolean).join(', ');
    if (!to) return [];
    console.log(`\n🔔 [notify:local] to ${to}\n   ${subject}\n   ${text}\n`);
    return [email && 'email', phone && 'sms'].filter(Boolean);
  },
};
