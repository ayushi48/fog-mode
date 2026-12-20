// Alert and advice text in English and Hindi.
import { stationName } from '../data/stations.js';
import { fmtIST } from './time.js';

const LEVEL = {
  en: { SAFE: 'Safe', AT_RISK: 'At risk', LIKELY_MISS: 'Likely miss' },
  hi: { SAFE: 'सुरक्षित', AT_RISK: 'खतरे में', LIKELY_MISS: 'छूट सकती है' },
};

function nextText(next, lang) {
  if (!next) return lang === 'hi' ? 'आज रात इस रूट पर और ट्रेन नहीं है' : 'no more trains on this route tonight';
  return lang === 'hi'
    ? `ट्रेन ${next.no} ${next.name}, ${fmtIST(next.dep)} (प्लेटफॉर्म ${next.platform})`
    : `train ${next.no} ${next.name} at ${fmtIST(next.dep)} (platform ${next.platform})`;
}

// Returns { title, body } for an alert.
export function alertMessage(alert, { trip, ev, next, fog }, lang = 'en') {
  const L = lang === 'hi' ? 'hi' : 'en';
  const no1 = trip.leg1.trainNo;
  const no2 = trip.leg2.trainNo;
  const st = stationName(trip.leg1.to, L);
  const d = ev.observedDelay;
  const gap = Math.max(0, ev.gapMin);
  const need = ev.transfer.min;
  const exp = fmtIST(ev.expectedArr);
  const nx = nextText(next, L);
  const en = L === 'en';

  switch (alert.type) {
    case 'started':
      return en
        ? { title: 'Tracking started', body: `We're watching ${no1} → ${no2}. Status: ${LEVEL.en[ev.level]}. You'll have ${gap} min to change at ${st} (you need ${need}).` }
        : { title: 'ट्रैकिंग शुरू', body: `हम ${no1} → ${no2} पर नज़र रख रहे हैं। स्थिति: ${LEVEL.hi[ev.level]}। ${st} पर ट्रेन बदलने के लिए ${gap} मिनट मिलेंगे (ज़रूरत ${need} मिनट)।` };
    case 'worse':
      if (alert.level === 'LIKELY_MISS') {
        return en
          ? { title: `You will likely miss train ${no2}`, body: `Train ${no1} is ${d} min late (expected at ${st} ${exp}). Next option: ${nx}.` }
          : { title: `ट्रेन ${no2} छूटने की संभावना है`, body: `ट्रेन ${no1} ${d} मिनट लेट है (${st} पहुँचने का अनुमान ${exp})। अगला विकल्प: ${nx}।` };
      }
      return en
        ? { title: 'Connection at risk', body: `Train ${no1} is ${d} min late (expected ${exp}). You'll have ${gap} min to change at ${st}, you need ${need}. Be ready. Backup: ${nx}.` }
        : { title: 'कनेक्शन खतरे में', body: `ट्रेन ${no1} ${d} मिनट लेट है (अनुमान ${exp})। ${st} पर ट्रेन बदलने के लिए ${gap} मिनट मिलेंगे, ज़रूरत ${need} मिनट की है। तैयार रहें। दूसरा विकल्प: ${nx}।` };
    case 'better':
      if (alert.level === 'SAFE') {
        return en
          ? { title: 'Good news: connection looks safe again', body: `Train ${no1} delay is now ${d} min. You'll have ${gap} min to change at ${st}.` }
          : { title: 'अच्छी खबर: कनेक्शन फिर सुरक्षित', body: `ट्रेन ${no1} की देरी अब ${d} मिनट है। ${st} पर ट्रेन बदलने के लिए ${gap} मिनट मिलेंगे।` };
      }
      return en
        ? { title: 'Update: you may still make it', body: `Train ${no1} delay is now ${d} min. It's tight: ${gap} min to change, you need ${need}. Stay ready.` }
        : { title: 'अपडेट: आप शायद ट्रेन पकड़ लें', body: `ट्रेन ${no1} की देरी अब ${d} मिनट है। समय कम है: ${gap} मिनट मिलेंगे, ज़रूरत ${need} मिनट। तैयार रहें।` };
    case 'stale':
      return en
        ? { title: 'Live updates lost', body: `No update for train ${no1} in ${ev.ageMin} min, so we're treating your connection as at risk. Backup: ${nx}.` }
        : { title: 'लाइव अपडेट नहीं मिल रहे', body: `ट्रेन ${no1} का ${ev.ageMin} मिनट से कोई अपडेट नहीं आया, इसलिए हम कनेक्शन को खतरे में मान रहे हैं। दूसरा विकल्प: ${nx}।` };
    case 'platform':
      return en
        ? { title: `Platform changed for train ${no2}`, body: `Train ${no2} now leaves from platform ${alert.to} (was ${alert.from}). You need about ${need} min to change.` }
        : { title: `ट्रेन ${no2} का प्लेटफॉर्म बदला`, body: `ट्रेन ${no2} अब प्लेटफॉर्म ${alert.to} से जाएगी (पहले ${alert.from})। ट्रेन बदलने में लगभग ${need} मिनट लगेंगे।` };
    case 'fog':
      return en
        ? { title: 'Dense fog on your route', body: `Dense fog is expected on your route. Train ${no1} has run about ${fog?.avgDelay ?? 35} min late on foggy nights. We'll keep watching and warn you early.` }
        : { title: 'आपके रूट पर घना कोहरा', body: `आपके रूट पर घना कोहरा रहने की संभावना है। कोहरे वाली रातों में ट्रेन ${no1} लगभग ${fog?.avgDelay ?? 35} मिनट लेट रही है। हम नज़र रखेंगे और पहले बताएँगे।` };
    case 'go_now':
      return en
        ? { title: 'Time to leave', body: `Leave by ${fmtIST(alert.leaveBy)} to catch train ${no1} at ${fmtIST(trip.leg1.schedDep)} from ${stationName(trip.leg1.from, L)}.` }
        : { title: 'निकलने का समय', body: `ट्रेन ${no1} (${fmtIST(trip.leg1.schedDep)}) पकड़ने के लिए ${fmtIST(alert.leaveBy)} तक ${stationName(trip.leg1.from, L)} के लिए निकलें।` };
    default:
      return { title: 'Fog Mode update', body: `Status: ${LEVEL[L][ev.level]}` };
  }
}

// Short message for a family member ("Inner Circle").
export function familyMessage({ trip, ev, next }, lang = 'en') {
  const name = trip.userName || 'Your family member';
  const dest = stationName(trip.leg2.to, lang);
  let eta = null;
  if (ev.level === 'LIKELY_MISS' && next) eta = next.arr;
  else if (trip.leg2.schedArr) eta = trip.leg2.schedArr + Math.round(ev.leg2Delay * 0.5) * 60000;
  if (lang === 'hi') {
    return `${ev.observedDelay ? `${name} की ट्रेन ${ev.observedDelay} मिनट लेट है।` : `${name} की ट्रेन समय पर है।`}${eta ? ` ${dest} पहुँचने का अनुमान: ${fmtIST(eta)}।` : ''} (Fog Mode)`;
  }
  return `${ev.observedDelay ? `${name}'s train is running ${ev.observedDelay} min late.` : `${name}'s train is on time.`}${eta ? ` Expected to reach ${dest} by ${fmtIST(eta)}.` : ''} (Fog Mode)`;
}

// Rule-based answer to "What should I do?"
export function ruleAdvice({ trip, ev, next }, lang = 'en') {
  const no1 = trip.leg1.trainNo;
  const no2 = trip.leg2.trainNo;
  const st = stationName(trip.leg1.to, lang);
  const p2 = trip.feeds?.leg2?.platform ?? '?';
  const nx = nextText(next, lang);
  const hi = lang === 'hi';
  let text;
  if (ev.level === 'SAFE') {
    text = hi
      ? `अपनी योजना पर टिके रहें। ट्रेन ${no1} लगभग ${fmtIST(ev.expectedArr)} तक ${st} पहुँचेगी। ट्रेन ${no2} के लिए प्लेटफॉर्म ${p2} तक जाने को ${ev.gapMin} मिनट मिलेंगे (ज़रूरत ${ev.transfer.min} मिनट)।`
      : `Stay on your plan. Train ${no1} should reach ${st} around ${fmtIST(ev.expectedArr)}. You'll have ${ev.gapMin} min to reach platform ${p2} for train ${no2} (you need ${ev.transfer.min}).`;
  } else if (ev.level === 'AT_RISK') {
    text = hi
      ? `तेज़ी से चलने के लिए तैयार रहें। ${st} से पहले सामान पैक रखें और दरवाज़े के पास रहें। ट्रेन ${no2} प्लेटफॉर्म ${p2} से ${fmtIST(trip.leg2.schedDep)} पर जाएगी। अगर देरी ${ev.delayLimit} मिनट से ज़्यादा हो जाए, तो ${nx} लें।`
      : `Be ready to move fast. Pack your bags and stand near the door before ${st}. Train ${no2} leaves from platform ${p2} at ${fmtIST(trip.leg2.schedDep)}. If the delay goes past ${ev.delayLimit} min, take ${nx} instead.`;
  } else {
    text = hi
      ? `आपकी ट्रेन ${no2} छूटने की संभावना ज़्यादा है। पुल पर भागें नहीं। इसकी जगह ${nx} लें। टिकट बदलने के नियम काउंटर पर पूछ लें।`
      : `You will most likely miss train ${no2}. Don't rush on the bridge. Take ${nx} instead. Ask at the counter about the ticket rules for changing trains.`;
  }
  if (ev.uncertain && ev.ageMin != null) {
    text += hi ? ` (लाइव डेटा ${ev.ageMin} मिनट पुराना है, इसे अनुमान मानें।)` : ` (Live data is ${ev.ageMin} min old, so treat this as a best guess.)`;
  }
  return text;
}
