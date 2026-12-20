// Station list for the website. Keep in step with backend/src/data/stations.js.
// A station that is not in the list is saved with the name the person typed.
export const STATIONS = [
  { code: 'NDLS', name: 'New Delhi', nameHi: 'नई दिल्ली', fogZone: true },
  { code: 'DLI', name: 'Delhi Jn', nameHi: 'दिल्ली जंक्शन', fogZone: true },
  { code: 'NZM', name: 'Hazrat Nizamuddin', nameHi: 'हज़रत निज़ामुद्दीन', fogZone: true },
  { code: 'ANVT', name: 'Anand Vihar Terminal', nameHi: 'आनंद विहार टर्मिनल', fogZone: true },
  { code: 'CNB', name: 'Kanpur Central', nameHi: 'कानपुर सेंट्रल', fogZone: true },
  { code: 'LKO', name: 'Lucknow Charbagh', nameHi: 'लखनऊ चारबाग', fogZone: true },
  { code: 'PNBE', name: 'Patna Jn', nameHi: 'पटना जंक्शन', fogZone: true },
  { code: 'GKP', name: 'Gorakhpur Jn', nameHi: 'गोरखपुर जंक्शन', fogZone: true },
  { code: 'PRYJ', name: 'Prayagraj Jn', nameHi: 'प्रयागराज जंक्शन', fogZone: true },
  { code: 'BSB', name: 'Varanasi Jn', nameHi: 'वाराणसी जंक्शन', fogZone: true },
  { code: 'DDU', name: 'Pt. Deen Dayal Upadhyaya Jn', nameHi: 'पं. दीनदयाल उपाध्याय जंक्शन', fogZone: true },
  { code: 'AYC', name: 'Ayodhya Cantt', nameHi: 'अयोध्या कैंट', fogZone: true },
  { code: 'AGC', name: 'Agra Cantt', nameHi: 'आगरा कैंट', fogZone: true },
  { code: 'MTJ', name: 'Mathura Jn', nameHi: 'मथुरा जंक्शन', fogZone: true },
  { code: 'ALJN', name: 'Aligarh Jn', nameHi: 'अलीगढ़ जंक्शन', fogZone: true },
  { code: 'GWL', name: 'Gwalior', nameHi: 'ग्वालियर', fogZone: true },
  { code: 'VGLJ', name: 'Jhansi (Virangana Lakshmibai)', nameHi: 'वीरांगना लक्ष्मीबाई झाँसी', fogZone: true },
  { code: 'MB', name: 'Moradabad', nameHi: 'मुरादाबाद', fogZone: true },
  { code: 'BE', name: 'Bareilly', nameHi: 'बरेली', fogZone: true },
  { code: 'ASR', name: 'Amritsar Jn', nameHi: 'अमृतसर जंक्शन', fogZone: true },
  { code: 'LDH', name: 'Ludhiana Jn', nameHi: 'लुधियाना जंक्शन', fogZone: true },
  { code: 'UMB', name: 'Ambala Cantt', nameHi: 'अंबाला कैंट', fogZone: true },
  { code: 'CDG', name: 'Chandigarh', nameHi: 'चंडीगढ़', fogZone: true },
  { code: 'JAT', name: 'Jammu Tawi', nameHi: 'जम्मू तवी', fogZone: true },
  { code: 'DDN', name: 'Dehradun', nameHi: 'देहरादून', fogZone: true },
  { code: 'HW', name: 'Haridwar Jn', nameHi: 'हरिद्वार जंक्शन', fogZone: true },
  { code: 'GAYA', name: 'Gaya Jn', nameHi: 'गया जंक्शन', fogZone: true },
  { code: 'MFP', name: 'Muzaffarpur Jn', nameHi: 'मुज़फ़्फ़रपुर जंक्शन', fogZone: true },
  { code: 'DBG', name: 'Darbhanga Jn', nameHi: 'दरभंगा जंक्शन', fogZone: true },
  { code: 'BGP', name: 'Bhagalpur', nameHi: 'भागलपुर', fogZone: true },
  { code: 'NJP', name: 'New Jalpaiguri', nameHi: 'न्यू जलपाईगुड़ी', fogZone: true },
  { code: 'HWH', name: 'Howrah Jn', nameHi: 'हावड़ा जंक्शन', fogZone: false },
  { code: 'SDAH', name: 'Sealdah', nameHi: 'सियालदह', fogZone: false },
  { code: 'DHN', name: 'Dhanbad Jn', nameHi: 'धनबाद जंक्शन', fogZone: false },
  { code: 'RNC', name: 'Ranchi', nameHi: 'रांची', fogZone: false },
  { code: 'GHY', name: 'Guwahati', nameHi: 'गुवाहाटी', fogZone: false },
  { code: 'BBS', name: 'Bhubaneswar', nameHi: 'भुवनेश्वर', fogZone: false },
  { code: 'JP', name: 'Jaipur Jn', nameHi: 'जयपुर जंक्शन', fogZone: false },
  { code: 'BPL', name: 'Bhopal Jn', nameHi: 'भोपाल जंक्शन', fogZone: false },
  { code: 'NGP', name: 'Nagpur Jn', nameHi: 'नागपुर जंक्शन', fogZone: false },
  { code: 'ADI', name: 'Ahmedabad Jn', nameHi: 'अहमदाबाद जंक्शन', fogZone: false },
  { code: 'MMCT', name: 'Mumbai Central', nameHi: 'मुंबई सेंट्रल', fogZone: false },
  { code: 'CSMT', name: 'Mumbai CSMT', nameHi: 'मुंबई सीएसएमटी', fogZone: false },
  { code: 'PUNE', name: 'Pune Jn', nameHi: 'पुणे जंक्शन', fogZone: false },
  { code: 'SC', name: 'Secunderabad Jn', nameHi: 'सिकंदराबाद जंक्शन', fogZone: false },
  { code: 'SBC', name: 'KSR Bengaluru', nameHi: 'केएसआर बेंगलुरु', fogZone: false },
  { code: 'MAS', name: 'Chennai Central', nameHi: 'चेन्नई सेंट्रल', fogZone: false },
];

const byCode = Object.fromEntries(STATIONS.map((s) => [s.code, s]));

// Station name in the app language. Unknown stations show the name as typed.
export const stn = (c, lang = 'en') => (lang === 'hi' && byCode[c]?.nameHi) || byCode[c]?.name || c || '';

// Turn what the person typed into a station code if we know it, else keep their text.
const norm = (s) => s.toLowerCase().replace(/\bjunction\b/g, 'jn').replace(/[.\s]+/g, ' ').trim();
export function toStation(text) {
  const n = norm(text || '');
  if (!n) return '';
  const hit = STATIONS.find((s) => norm(s.code) === n || norm(s.name) === n || norm(s.nameHi) === n);
  return hit ? hit.code : text.trim().replace(/\s+/g, ' ');
}
