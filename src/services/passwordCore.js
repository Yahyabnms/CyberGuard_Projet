// Pure scoring and parsing. Randomness, hashing and HTTP come from the platform adapter.
const GROUPS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{}:,.?/',
};

const DEFAULT_OPTIONS = Object.freeze({
  length: 20, uppercase: true, lowercase: true, digits: true,
  symbols: true, excludeSimilar: true,
});

async function generate(options, randomBytes) {
  const config = { ...DEFAULT_OPTIONS, ...options };
  if (!Number.isInteger(config.length) || config.length < 8 || config.length > 64) {
    throw new RangeError('Choisissez une longueur entre 8 et 64.');
  }
  const groups = Object.entries(GROUPS)
    .filter(([key]) => config[key])
    .map(([, chars]) => config.excludeSimilar ? chars.replace(/[0O1Il|]/g, '') : chars);
  if (!groups.length) throw new RangeError('Activez au moins un groupe.');

  // Reject the incomplete interval at the top of the byte range to avoid modulo bias.
  const alphabet = groups.join('');
  const limit = 256 - (256 % alphabet.length);
  let candidate = '';
  for (let batch = 0; batch < 128; batch++) {
    const bytes = await randomBytes(256);
    for (const value of bytes) {
      if (value >= limit) continue;
      candidate += alphabet[value % alphabet.length];
      if (candidate.length === config.length) {
        // Accept only full samples containing each selected group.
        if (groups.every(group => [...candidate].some(ch => group.includes(ch)))) {
          return candidate;
        }
        candidate = '';
      }
    }
  }
  throw new Error('Génération indisponible. Réessayez.');
}

const labels = ['Très faible', 'Faible', 'Moyen', 'Bon', 'Fort'];
const common = /^(?:password|motdepasse|azerty|qwerty|welcome|admin|letmein|iloveyou|bonjour|football|cyberguard|123456|000000|abc123)[\d\W_]*$/i;
const sequences = ['0123456789', 'abcdefghijklmnopqrstuvwxyz', 'azertyuiop', 'qwertyuiop', 'qsdfghjklm','asdfghjkl'];
function scorePassword(password) {
  const chars = Array.from(password);
  const length = chars.length;
  const lower = password.toLowerCase();
  const feedback = [];
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/]
    .filter(pattern => pattern.test(password)).length;
  const repeated = /(.{1,6})\1{2}/iu.test(password);
  const sequential = sequences.some(seq => {
    for (let i = 0; i <= seq.length - 4; i++) {
      const chunk = seq.slice(i, i + 4);
      if (lower.includes(chunk) || lower.includes([...chunk].reverse().join(''))) return true;
    }
    return false;
  });
  // A local teaching heuristic, never an estimate of cracking time.
  let score = length < 8 ? 0 : length < 12 ? 1 : length < 16 ? 2 : length < 20 ? 3 : 4;
  if (length < 16) feedback.push('Visez au moins 16 caractères.');
  if (classes < 2 && length < 24) {
    score = Math.min(score, 2);
    feedback.push('Ajoutez des mots indépendants ou variez les caractères.');
  }
  if (sequential) {
    score = Math.min(score, 2);
    feedback.push('Évitez les suites prévisibles.');
  }
  if (repeated || new Set(chars).size < 5) {
    score = Math.min(score, 1);
    if (length) feedback.push('Évitez les répétitions.');
  }
  if (!password.trim() || common.test(password)) {
    score = 0;
    if (length) feedback.push('Choisissez une autre combinaison.');
  }
  return { score, label: labels[score], feedback };
}

function parseRange(text, suffix) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Invalid range');
  let count = 0;
  for (const line of text.trim().split(/\r?\n/)) {
    const row = /^([A-F0-9]{35}):(\d+)$/i.exec(line);
    if (!row || !Number.isSafeInteger(Number(row[2]))) throw new Error('Invalid row');
    if (row[1].toUpperCase() === suffix) count = Math.max(count, Number(row[2]));
  }
  return { breached: count > 0, count };
}

async function lookup(password, digest, request, signal) {
  if (!password) throw new Error('Saisissez un mot de passe.');
  try {
    const hash = (await digest(password)).toUpperCase();
    if (!/^[A-F0-9]{40}$/.test(hash) || signal?.aborted) throw new Error();
    const text = await request('https://api.pwnedpasswords.com/range/' + hash.slice(0, 5), {
      method: 'GET', headers: { 'Add-Padding': 'true' }, signal,
    });
    return parseRange(text, hash.slice(5));
  } catch {
    const error = new Error('Vérification indisponible. Résultat inconnu.');
    error.name = 'AppError';
    error.code = 'BREACH_UNAVAILABLE';
    throw error;
  }
}

module.exports = { DEFAULT_OPTIONS, generate, scorePassword, parseRange, lookup };
