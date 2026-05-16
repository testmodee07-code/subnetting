import { useState, useCallback } from "react";

// ─── IP UTILITIES ───
function ipToNum(ip) {
  return ip.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct), 0) >>> 0;
}
function numToIp(num) {
  return [(num>>>24)&255,(num>>>16)&255,(num>>>8)&255,num&255].join('.');
}
function prefixToMask(p) {
  return p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0;
}
function maskToPrefix(mask) {
  let n = mask, c = 0;
  while (n) { c += n & 1; n >>>= 1; }
  return c;
}
function numToBits(num) {
  return Array.from({length:32}, (_,i) => (num >>> (31-i)) & 1);
}
function calcSubnetInfo(ip, prefix) {
  const ipNum = ipToNum(ip);
  const maskNum = prefixToMask(prefix);
  const netNum = (ipNum & maskNum) >>> 0;
  const bcNum = (netNum | (~maskNum >>> 0)) >>> 0;
  const total = Math.pow(2, 32 - prefix);
  const usable = Math.max(0, total - 2);
  const firstOctet = parseInt(ip.split('.')[0]);
  const cls = firstOctet < 128 ? 'A' : firstOctet < 192 ? 'B' : firstOctet < 224 ? 'C' : 'D/E';
  return {
    network: numToIp(netNum),
    broadcast: numToIp(bcNum),
    first: prefix < 31 ? numToIp(netNum + 1) : numToIp(netNum),
    last: prefix < 31 ? numToIp(bcNum - 1) : numToIp(bcNum),
    mask: numToIp(maskNum),
    wildcard: numToIp(~maskNum >>> 0),
    usable, total, cls, prefix,
    cidr: numToIp(netNum) + '/' + prefix,
    ipBits: numToBits(ipNum),
    maskBits: numToBits(maskNum),
    netBits: numToBits(netNum),
  };
}

// Random IP + prefix generator for practice
function randomSubnetQ(difficulty = 'medium') {
  const ranges = {
    easy:   { prefixes: [24,25,26,27], octets: [[192,168],[10,0],[172,16]] },
    medium: { prefixes: [25,26,27,28,29], octets: [[192,168],[10,1],[172,20]] },
    hard:   { prefixes: [20,21,22,23,24,25,26,27,28,29,30], octets: [[10,0],[172,16],[192,168]] }
  };
  const cfg = ranges[difficulty];
  const prefix = cfg.prefixes[Math.floor(Math.random() * cfg.prefixes.length)];
  const base = cfg.octets[Math.floor(Math.random() * cfg.octets.length)];
  const third = Math.floor(Math.random() * 256);
  const fourth = Math.floor(Math.random() * 256);
  const ip = `${base[0]}.${base[1]}.${third}.${fourth}`;
  const info = calcSubnetInfo(ip, prefix);
  return { ip, prefix, ...info };
}

// MCQ question from subnet
function makeMcq(q) {
  const types = ['network','broadcast','first','last','usable','mask'];
  const type = types[Math.floor(Math.random() * types.length)];
  const labels = {
    network: 'Network Address',
    broadcast: 'Broadcast Address',
    first: 'First Usable Host',
    last: 'Last Usable Host',
    usable: 'Number of Usable Hosts',
    mask: 'Subnet Mask',
  };
  const correct = type === 'usable' ? String(q.usable) : q[type];
  // Generate wrong options
  const wrong = new Set();
  while (wrong.size < 3) {
    if (type === 'usable') {
      const variants = [q.usable - 2, q.usable + 2, q.usable * 2, Math.floor(q.usable / 2), q.total, q.usable - 1, q.usable + 1];
      const v = variants[Math.floor(Math.random() * variants.length)];
      if (v > 0 && String(v) !== correct) wrong.add(String(v));
    } else if (type === 'mask') {
      const fakes = [24,25,26,27,28,29,30].filter(p => p !== q.prefix);
      const fp = fakes[Math.floor(Math.random() * fakes.length)];
      const fm = numToIp(prefixToMask(fp));
      if (fm !== correct) wrong.add(fm);
    } else {
      // Offset the IP by random amounts
      const num = ipToNum(correct);
      const offsets = [-256, -128, -2, 2, 128, 256, 512, -512];
      const off = offsets[Math.floor(Math.random() * offsets.length)];
      const fakeIp = numToIp(Math.max(0, (num + off) >>> 0));
      if (fakeIp !== correct) wrong.add(fakeIp);
    }
  }
  const options = [correct, ...wrong].sort(() => Math.random() - 0.5);
  return { question: `${q.ip}/${q.prefix} ka ${labels[type]} kya hai?`, correct, options, type, labels };
}

// ─── COLORS / THEME ───
const C = {
  bg: '#0f172a', card: '#1e293b', border: '#334155', 
  accent: '#38bdf8', green: '#4ade80', red: '#f87171',
  yellow: '#fbbf24', purple: '#a78bfa', text: '#e2e8f0', muted: '#94a3b8',
  netBit: '#1d4ed8', hostBit: '#166534',
};

const LESSONS = [
  {
    id: 'basics',
    title: '📦 IP Address Basics',
    icon: '🌐',
    content: `
      <h3>IP Address kya hoti hai?</h3>
      <p>Soch lo har ghar ka ek address hota hai — <strong>192.168.1.100</strong> bhi aisa hi ek address hai network mein. Ye 4 parts (octets) mein hoti hai, har part 0-255 ke beech.</p>
      <div class="lesson-box blue">
        <strong>🏠 Real-life analogy:</strong> IP address = Tera ghar ka pura address (mohalla + gali + ghar number)<br>
        <strong>Format:</strong> 192.168.10.50 = 4 octets, dots se alag
      </div>
      <h3>Binary kya hai?</h3>
      <p>Computer sirf 0 aur 1 samjhta hai. <code>192</code> binary mein hota hai <code>11000000</code>. Har octet = 8 bits.</p>
      <div class="lesson-box green">
        <strong>Easy Trick:</strong> 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = in 8 powers ka sum hai<br>
        192 = 128 + 64 = <strong>11000000</strong>
      </div>
    `
  },
  {
    id: 'masks',
    title: '🎭 Subnet Mask Samjho',
    icon: '🔢',
    content: `
      <h3>Subnet Mask kya karta hai?</h3>
      <p>Subnet mask batata hai — IP address mein <strong>konse bits Network ke hain</strong> aur <strong>konse Host ke hain</strong>.</p>
      <div class="lesson-box blue">
        <strong>/24 ka matlab:</strong> Pehle 24 bits = Network, baaki 8 bits = Hosts<br>
        255.255.255.0 → binary mein 24 ones phir 8 zeros
      </div>
      <h3>CIDR Notation</h3>
      <p>/24, /26, /30 — yeh slash ke baad number = kitne bits network ke hain.</p>
      <div class="cheat-table">
        <div class="ct-row header"><span>CIDR</span><span>Mask</span><span>Hosts</span><span>Use</span></div>
        <div class="ct-row"><span>/30</span><span>255.255.255.252</span><span>2</span><span>WAN link</span></div>
        <div class="ct-row"><span>/29</span><span>255.255.255.248</span><span>6</span><span>Small server</span></div>
        <div class="ct-row"><span>/28</span><span>255.255.255.240</span><span>14</span><span>Small dept</span></div>
        <div class="ct-row"><span>/27</span><span>255.255.255.224</span><span>30</span><span>30 users</span></div>
        <div class="ct-row"><span>/26</span><span>255.255.255.192</span><span>62</span><span>60 users</span></div>
        <div class="ct-row"><span>/25</span><span>255.255.255.128</span><span>126</span><span>Half /24</span></div>
        <div class="ct-row"><span>/24</span><span>255.255.255.0</span><span>254</span><span>Standard LAN</span></div>
      </div>
    `
  },
  {
    id: 'formula',
    title: '🧮 Subnetting Formula',
    icon: '📐',
    content: `
      <h3>The Magic Formula</h3>
      <div class="lesson-box yellow">
        <strong>Usable Hosts = 2^(host bits) − 2</strong><br>
        <em>-2 isliye: 1 network address + 1 broadcast address reserved hote hain</em>
      </div>
      <h3>Step-by-Step — 192.168.10.0/26</h3>
      <div class="steps">
        <div class="step"><span class="step-n">1</span><div><strong>Host bits count karo:</strong> 32 - 26 = 6 host bits</div></div>
        <div class="step"><span class="step-n">2</span><div><strong>Total addresses:</strong> 2^6 = 64</div></div>
        <div class="step"><span class="step-n">3</span><div><strong>Usable hosts:</strong> 64 - 2 = 62</div></div>
        <div class="step"><span class="step-n">4</span><div><strong>Network address:</strong> 192.168.10.0 (first IP)</div></div>
        <div class="step"><span class="step-n">5</span><div><strong>Broadcast:</strong> 192.168.10.63 (last IP = 0 + 64 - 1)</div></div>
        <div class="step"><span class="step-n">6</span><div><strong>First host:</strong> 192.168.10.1 | <strong>Last host:</strong> 192.168.10.62</div></div>
      </div>
      <div class="lesson-box green">
        <strong>Block Size Trick:</strong> Block size = 2^(host bits) = 64<br>
        Agle subnet start hoga: 192.168.10.64
      </div>
    `
  },
  {
    id: 'vlsm',
    title: '🌳 VLSM — Variable Length',
    icon: '🏗️',
    content: `
      <h3>VLSM kya hai?</h3>
      <p>VLSM matlab — alag-alag subnets ko alag-alag size de sako. IP address waste na ho!</p>
      <div class="lesson-box blue">
        <strong>Example:</strong> 192.168.1.0/24 ko divide karna hai:<br>
        • Sales dept: 60 users chahiye → /26 (62 hosts)<br>
        • HR dept: 25 users → /27 (30 hosts)<br>
        • IT dept: 10 users → /28 (14 hosts)<br>
        • WAN link: 2 devices → /30 (2 hosts)
      </div>
      <h3>VLSM Rule</h3>
      <div class="steps">
        <div class="step"><span class="step-n">1</span><div>Sabse bada subnet pehle allocate karo (largest first)</div></div>
        <div class="step"><span class="step-n">2</span><div>Har subnet ke baad next subnet wahan shuru hoga jahan broadcast khatam hua + 1</div></div>
        <div class="step"><span class="step-n">3</span><div>Kabhi overlap mat karo — check karo ranges!</div></div>
      </div>
      <div class="lesson-box yellow">
        <strong>⚠️ Exam Trap:</strong> VLSM mein hamesha largest to smallest order mein jaao!
      </div>
    `
  },
  {
    id: 'wildcards',
    title: '🃏 Wildcard Masks',
    icon: '🎯',
    content: `
      <h3>Wildcard Mask kya hai?</h3>
      <p>Wildcard mask = Subnet mask ka ulta (inverse). ACL aur OSPF mein use hota hai.</p>
      <div class="lesson-box blue">
        <strong>Formula:</strong> 255.255.255.255 − Subnet Mask = Wildcard<br><br>
        /24 → mask 255.255.255.0 → wildcard = 0.0.0.255<br>
        /26 → mask 255.255.255.192 → wildcard = 0.0.0.63<br>
        /30 → mask 255.255.255.252 → wildcard = 0.0.0.3
      </div>
      <div class="lesson-box green">
        <strong>0 = match karo (strict)</strong><br>
        <strong>255 = kuch bhi chalta hai (ignore karo)</strong>
      </div>
      <h3>OSPF Example</h3>
      <div class="steps">
        <div class="step"><span class="step-n">R</span><div><code>network 192.168.10.0 0.0.0.63 area 0</code><br>→ Yeh /26 subnet advertise karega</div></div>
      </div>
    `
  }
];

// ─── MAIN APP ───
export default function SubnetMaster() {
  const [tab, setTab] = useState('learn');
  const [lessonIdx, setLessonIdx] = useState(0);
  
  // Calculator state
  const [calcIp, setCalcIp] = useState('192.168.10.100');
  const [calcPrefix, setCalcPrefix] = useState('26');
  const [calcResult, setCalcResult] = useState(null);
  const [calcError, setCalcError] = useState('');

  // Practice state
  const [difficulty, setDifficulty] = useState('medium');
  const [currentQ, setCurrentQ] = useState(null);
  const [mcq, setMcq] = useState(null);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [showAnswer, setShowAnswer] = useState(false);

  // AI Questions state
  const [aiTopic, setAiTopic] = useState('subnetting CIDR calculation /26 and /27');
  const [aiQuestions, setAiQuestions] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiAnswered, setAiAnswered] = useState({});

  // ─── CALCULATOR ───
  function doCalc() {
    setCalcError('');
    setCalcResult(null);
    const ipRx = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/;
    if (!ipRx.test(calcIp)) { setCalcError('Invalid IP format! Example: 192.168.10.1'); return; }
    const p = parseInt(calcPrefix.replace('/', ''));
    if (isNaN(p) || p < 0 || p > 32) { setCalcError('Prefix 0-32 ke beech hona chahiye!'); return; }
    try {
      setCalcResult(calcSubnetInfo(calcIp, p));
    } catch(e) { setCalcError('Calculation error. IP check karo.'); }
  }

  // ─── PRACTICE ───
  function newQuestion() {
    setShowAnswer(false);
    setSelected(null);
    const q = randomSubnetQ(difficulty);
    setCurrentQ(q);
    setMcq(makeMcq(q));
  }

  function handleAnswer(opt) {
    if (selected !== null) return;
    setSelected(opt);
    setShowAnswer(true);
    const isCorrect = opt === mcq.correct;
    setScore(s => ({ correct: s.correct + (isCorrect ? 1 : 0), total: s.total + 1 }));
  }

  // ─── AI QUESTIONS ───
  async function generateAiQuestions() {
    setAiLoading(true);
    setAiError('');
    setAiQuestions([]);
    setAiAnswered({});
    try {
      const prompt = `Generate 5 unique exam-style subnetting MCQ questions in Hinglish about: "${aiTopic}". RULES: Har question alag ho, 4 options dena, ek hi correct answer, real IP addresses use karo, mix difficulty, Hinglish mein likhna. Return ONLY this exact JSON, no extra text: {"questions":[{"q":"Question?","options":["A","B","C","D"],"correct":"A","explanation":"Short explanation"}]}`;

      const res = await fetch('/api/ask-claude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: 'You are a subnetting exam generator. Respond ONLY with valid JSON, no markdown, no extra text.' },
            { role: 'user', content: prompt }
          ]
        })
      });
      const data = await res.json();
      let text = data.content?.find(b => b.type === 'text')?.text || '';
      text = text.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(text);
      setAiQuestions(parsed.questions || []);
    } catch(e) {
      setAiError('Questions generate nahi hue. Dobara try karo!');
    }
    setAiLoading(false);
  }

  function handleAiAnswer(qi, opt) {
    if (aiAnswered[qi] !== undefined) return;
    setAiAnswered(a => ({ ...a, [qi]: opt }));
  }

  const lesson = LESSONS[lessonIdx];

  return (
    <div style={{ background: C.bg, minHeight: '100vh', fontFamily: "'Courier New', monospace", color: C.text }}>
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: ${C.bg}; }
        .tab-btn { cursor: pointer; padding: 10px 18px; border: none; font-family: 'Courier New', monospace; font-size: 12px; font-weight: 700; letter-spacing: 1px; border-radius: 8px; transition: all .2s; }
        .tab-btn.active { background: ${C.accent}; color: #0f172a; }
        .tab-btn:not(.active) { background: ${C.card}; color: ${C.muted}; }
        .tab-btn:not(.active):hover { background: #334155; color: ${C.text}; }
        .card { background: ${C.card}; border: 1px solid ${C.border}; border-radius: 12px; padding: 20px; margin-bottom: 14px; }
        .lesson-box { border-radius: 8px; padding: 12px 16px; margin: 12px 0; font-size: 13px; line-height: 1.7; }
        .lesson-box.blue { background: #1e3a5f; border: 1px solid #1d4ed8; }
        .lesson-box.green { background: #14532d; border: 1px solid #16a34a; }
        .lesson-box.yellow { background: #422006; border: 1px solid #d97706; }
        .cheat-table { margin-top: 12px; }
        .ct-row { display: grid; grid-template-columns: 60px 1fr 60px 1fr; gap: 8px; padding: 7px 10px; border-bottom: 1px solid ${C.border}; font-size: 12px; }
        .ct-row.header { background: #1e293b; font-weight: 700; color: ${C.accent}; border-radius: 6px 6px 0 0; }
        .steps { display: flex; flex-direction: column; gap: 8px; margin: 12px 0; }
        .step { display: flex; gap: 10px; align-items: flex-start; font-size: 13px; line-height: 1.6; }
        .step-n { background: ${C.accent}; color: #0f172a; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 900; flex-shrink: 0; margin-top: 1px; }
        code { background: #0f172a; color: ${C.accent}; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
        h3 { color: ${C.accent}; font-size: 14px; margin: 14px 0 8px; }
        p { font-size: 13px; line-height: 1.7; color: ${C.text}; margin-bottom: 8px; }
        input { background: #0f172a; border: 1.5px solid ${C.border}; color: ${C.text}; padding: 8px 12px; border-radius: 8px; font-family: 'Courier New', monospace; font-size: 13px; outline: none; width: 100%; }
        input:focus { border-color: ${C.accent}; }
        button.primary { background: ${C.accent}; color: #0f172a; border: none; padding: 10px 20px; border-radius: 8px; cursor: pointer; font-family: 'Courier New', monospace; font-weight: 700; font-size: 13px; }
        button.primary:hover { opacity: 0.85; }
        .result-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
        .result-item { background: #0f172a; border: 1px solid ${C.border}; border-radius: 8px; padding: 10px 14px; }
        .result-label { font-size: 10px; color: ${C.muted}; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 4px; }
        .result-value { font-size: 14px; font-weight: 700; color: ${C.green}; }
        .bit-row { display: flex; align-items: center; gap: 3px; flex-wrap: wrap; }
        .bit { width: 18px; height: 22px; display: flex; align-items: center; justify-content: center; border-radius: 3px; font-size: 11px; font-weight: 700; }
        .bit.n { background: ${C.netBit}; color: #93c5fd; }
        .bit.h { background: ${C.hostBit}; color: #86efac; }
        .bit.sep { width: 6px; height: 22px; }
        .opt-btn { width: 100%; text-align: left; padding: 11px 16px; border-radius: 8px; border: 2px solid ${C.border}; background: #0f172a; color: ${C.text}; cursor: pointer; font-family: 'Courier New', monospace; font-size: 13px; margin-bottom: 8px; transition: all .15s; }
        .opt-btn:hover:not(:disabled) { border-color: ${C.accent}; background: #1e3a5f; }
        .opt-btn.correct { border-color: ${C.green}; background: #14532d; color: ${C.green}; }
        .opt-btn.wrong { border-color: ${C.red}; background: #450a0a; color: ${C.red}; }
        .opt-btn:disabled { cursor: default; }
        .score-pill { display: inline-block; background: #1e293b; border: 1px solid ${C.border}; padding: 6px 14px; border-radius: 20px; font-size: 12px; color: ${C.muted}; }
        .ai-q { background: #0f172a; border: 1px solid ${C.border}; border-radius: 10px; padding: 14px; margin-bottom: 12px; }
        .ai-q-text { font-size: 13px; margin-bottom: 10px; line-height: 1.65; color: ${C.text}; }
        .diff-btn { padding: 6px 14px; border-radius: 6px; border: none; cursor: pointer; font-family: 'Courier New', monospace; font-size: 11px; font-weight: 700; transition: all .15s; }
        .lesson-nav { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
        .lnav-btn { padding: 7px 12px; border-radius: 8px; border: none; cursor: pointer; font-family: 'Courier New', monospace; font-size: 11px; font-weight: 700; transition: all .15s; background: ${C.card}; color: ${C.muted}; }
        .lnav-btn.active { background: ${C.accent}; color: #0f172a; }
        .lnav-btn:hover:not(.active) { background: #334155; color: ${C.text}; }
        .explanation-box { background: #1e293b; border: 1px solid ${C.accent}; border-radius: 8px; padding: 12px; margin-top: 10px; font-size: 12.5px; line-height: 1.7; color: ${C.text}; }
        textarea { background: #0f172a; border: 1.5px solid ${C.border}; color: ${C.text}; padding: 10px 12px; border-radius: 8px; font-family: 'Courier New', monospace; font-size: 13px; outline: none; width: 100%; resize: vertical; }
        textarea:focus { border-color: ${C.accent}; }
        .spinner { display: inline-block; width: 20px; height: 20px; border: 3px solid #334155; border-top-color: ${C.accent}; border-radius: 50%; animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 600px) { .result-grid { grid-template-columns: 1fr; } .ct-row { grid-template-columns: 50px 1fr 50px 1fr; font-size: 11px; } }
      `}</style>

      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#0f172a,#1e3a5f)', padding: '20px 16px 16px', textAlign: 'center', borderBottom: `1px solid ${C.border}` }}>
        <div style={{ fontSize: 26, marginBottom: 4 }}>📡</div>
        <div style={{ fontSize: 20, fontWeight: 900, color: '#fff', letterSpacing: 1 }}>SUBNET MASTER</div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,.5)', letterSpacing: 2, marginTop: 4 }}>LEARN · PRACTICE · AI EXAM MODE</div>
        <div style={{ marginTop: 14, display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {['learn','calculator','practice','ai-exam'].map(t => (
            <button key={t} className={`tab-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t === 'learn' ? '📚 SIKHO' : t === 'calculator' ? '🧮 CALC' : t === 'practice' ? '🎯 PRACTICE' : '🤖 AI EXAM'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 720, margin: '0 auto', padding: '16px' }}>

        {/* ─── LEARN TAB ─── */}
        {tab === 'learn' && (
          <div>
            <div className="lesson-nav">
              {LESSONS.map((l, i) => (
                <button key={l.id} className={`lnav-btn ${lessonIdx === i ? 'active' : ''}`} onClick={() => setLessonIdx(i)}>
                  {l.icon} {l.title.replace(/^[^ ]+ /, '')}
                </button>
              ))}
            </div>
            <div className="card">
              <div style={{ fontSize: 16, fontWeight: 800, color: C.accent, marginBottom: 12 }}>{lesson.title}</div>
              <div dangerouslySetInnerHTML={{ __html: lesson.content }} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between' }}>
              <button className="primary" style={{ opacity: lessonIdx === 0 ? 0.4 : 1 }} onClick={() => lessonIdx > 0 && setLessonIdx(i => i - 1)}>← Pichla</button>
              <div style={{ fontSize: 12, color: C.muted, alignSelf: 'center' }}>{lessonIdx + 1} / {LESSONS.length}</div>
              <button className="primary" style={{ opacity: lessonIdx === LESSONS.length - 1 ? 0.4 : 1 }} onClick={() => lessonIdx < LESSONS.length - 1 && setLessonIdx(i => i + 1)}>Agla →</button>
            </div>
          </div>
        )}

        {/* ─── CALCULATOR TAB ─── */}
        {tab === 'calculator' && (
          <div>
            <div className="card">
              <div style={{ fontSize: 14, fontWeight: 800, color: C.accent, marginBottom: 14 }}>🧮 Subnet Calculator</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, letterSpacing: 1 }}>IP ADDRESS</div>
                  <input value={calcIp} onChange={e => setCalcIp(e.target.value)} placeholder="192.168.10.100" />
                </div>
                <div>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 4, letterSpacing: 1 }}>PREFIX</div>
                  <input value={calcPrefix} onChange={e => setCalcPrefix(e.target.value)} placeholder="/26" style={{ width: 70 }} />
                </div>
              </div>
              {calcError && <div style={{ color: C.red, fontSize: 12, marginBottom: 8 }}>❌ {calcError}</div>}
              <button className="primary" onClick={doCalc} style={{ width: '100%' }}>Calculate ➜</button>
            </div>

            {calcResult && (
              <div className="card">
                <div style={{ fontSize: 12, fontWeight: 800, color: C.accent, marginBottom: 14, letterSpacing: 1 }}>
                  RESULTS — {calcResult.cidr}
                </div>
                <div className="result-grid">
                  {[
                    ['Network Address', calcResult.network],
                    ['Broadcast', calcResult.broadcast],
                    ['First Host', calcResult.first],
                    ['Last Host', calcResult.last],
                    ['Subnet Mask', calcResult.mask],
                    ['Wildcard Mask', calcResult.wildcard],
                    ['Usable Hosts', calcResult.usable.toLocaleString()],
                    ['Total Addresses', calcResult.total.toLocaleString()],
                    ['IP Class', 'Class ' + calcResult.cls],
                    ['CIDR', calcResult.cidr],
                  ].map(([label, value]) => (
                    <div key={label} className="result-item">
                      <div className="result-label">{label}</div>
                      <div className="result-value">{value}</div>
                    </div>
                  ))}
                </div>

                {/* Binary Visualization */}
                <div style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, marginBottom: 10, display: 'flex', gap: 12 }}>
                    <span><span style={{ background: C.netBit, color: '#93c5fd', padding: '2px 6px', borderRadius: 3 }}>N</span> Network bit</span>
                    <span><span style={{ background: C.hostBit, color: '#86efac', padding: '2px 6px', borderRadius: 3 }}>H</span> Host bit</span>
                  </div>
                  {[['IP', calcResult.ipBits], ['Mask', calcResult.maskBits], ['Network', calcResult.netBits]].map(([label, bits]) => (
                    <div key={label} style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 11, color: C.muted, width: 60, display: 'inline-block' }}>{label}</div>
                      <div className="bit-row" style={{ display: 'inline-flex' }}>
                        {bits.map((b, i) => (
                          <>
                            {i > 0 && i % 8 === 0 && <div key={`sep-${i}`} className="bit sep" />}
                            <div key={i} className={`bit ${i < calcResult.prefix ? 'n' : 'h'}`}>{b}</div>
                          </>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: 12, background: '#0f172a', borderRadius: 8, padding: 12, fontSize: 12, color: C.muted }}>
                  <strong style={{ color: C.accent }}>Formula:</strong> Usable = 2^{32 - calcResult.prefix} − 2 = <strong style={{ color: C.green }}>{calcResult.usable}</strong>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ─── PRACTICE TAB ─── */}
        {tab === 'practice' && (
          <div>
            {/* Score & Difficulty */}
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1 }}>SCORE</div>
                <div style={{ fontSize: 22, fontWeight: 900, color: score.total > 0 ? (score.correct / score.total >= 0.7 ? C.green : C.red) : C.accent }}>
                  {score.correct}/{score.total}
                  {score.total > 0 && <span style={{ fontSize: 13, color: C.muted, marginLeft: 8 }}>({Math.round(score.correct / score.total * 100)}%)</span>}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, marginBottom: 6 }}>DIFFICULTY</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {['easy', 'medium', 'hard'].map(d => (
                    <button key={d} className="diff-btn" onClick={() => { setDifficulty(d); }} style={{
                      background: difficulty === d ? (d === 'easy' ? C.green : d === 'medium' ? C.yellow : C.red) : '#334155',
                      color: difficulty === d ? '#0f172a' : C.muted,
                    }}>{d.toUpperCase()}</button>
                  ))}
                </div>
              </div>
              <button className="primary" onClick={newQuestion}>New Question 🔄</button>
            </div>

            {!mcq && (
              <div style={{ textAlign: 'center', padding: 40, color: C.muted }}>
                👆 "New Question" button dabao — practice shuru karo!
              </div>
            )}

            {mcq && currentQ && (
              <div className="card">
                <div style={{ fontSize: 13, fontWeight: 700, color: C.accent, marginBottom: 12, letterSpacing: 1 }}>QUESTION</div>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 18, lineHeight: 1.6 }}>{mcq.question}</div>
                {mcq.options.map(opt => {
                  let cls = 'opt-btn';
                  if (showAnswer) {
                    if (opt === mcq.correct) cls += ' correct';
                    else if (opt === selected) cls += ' wrong';
                  }
                  return (
                    <button key={opt} className={cls} disabled={showAnswer} onClick={() => handleAnswer(opt)}>
                      {opt === mcq.correct && showAnswer ? '✅ ' : opt === selected && showAnswer ? '❌ ' : ''}{opt}
                    </button>
                  );
                })}
                {showAnswer && (
                  <div className="explanation-box">
                    {selected === mcq.correct
                      ? <span style={{ color: C.green }}>✅ Sahi jawab!</span>
                      : <span style={{ color: C.red }}>❌ Galat. Sahi tha: <strong>{mcq.correct}</strong></span>}
                    <br /><br />
                    <strong style={{ color: C.accent }}>Breakdown:</strong><br />
                    🌐 Network: {currentQ.network} | 📡 Broadcast: {currentQ.broadcast}<br />
                    🟢 First Host: {currentQ.first} | 🔴 Last Host: {currentQ.last}<br />
                    👥 Usable: {currentQ.usable} | 🎭 Mask: {currentQ.mask}<br /><br />
                    <em style={{ color: C.muted }}>Formula: 2^{32 - currentQ.prefix} − 2 = {currentQ.usable} usable hosts</em>
                  </div>
                )}
                {showAnswer && (
                  <button className="primary" onClick={newQuestion} style={{ width: '100%', marginTop: 12 }}>Agla Question ➜</button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ─── AI EXAM TAB ─── */}
        {tab === 'ai-exam' && (
          <div>
            <div className="card">
              <div style={{ fontSize: 14, fontWeight: 800, color: C.accent, marginBottom: 10 }}>🤖 AI Exam Generator</div>
              <div style={{ fontSize: 12, color: C.muted, marginBottom: 12 }}>Topic daalo — AI har baar naye unique exam questions banayega!</div>
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, marginBottom: 6 }}>EXAM TOPIC</div>
                <textarea
                  value={aiTopic}
                  onChange={e => setAiTopic(e.target.value)}
                  rows={2}
                  placeholder="e.g. VLSM subnetting, wildcard masks, CIDR..."
                />
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                {['Subnetting /24 to /30', 'VLSM design', 'Wildcard masks ACL', 'Network & Broadcast address', 'Hosts per subnet formula'].map(t => (
                  <button key={t} onClick={() => setAiTopic(t)} style={{
                    padding: '5px 10px', border: `1px solid ${C.border}`, background: '#0f172a',
                    color: C.muted, borderRadius: 6, cursor: 'pointer', fontSize: 11,
                    fontFamily: 'Courier New', transition: 'all .15s'
                  }}>{t}</button>
                ))}
              </div>
              <button className="primary" onClick={generateAiQuestions} disabled={aiLoading} style={{ width: '100%' }}>
                {aiLoading ? <span><span className="spinner" style={{ verticalAlign: 'middle', marginRight: 8 }}></span>Generating...</span> : '⚡ Generate 5 Questions'}
              </button>
              {aiError && <div style={{ color: C.red, fontSize: 12, marginTop: 8 }}>⚠️ {aiError}</div>}
            </div>

            {aiQuestions.length > 0 && (
              <div>
                <div style={{ fontSize: 12, color: C.muted, marginBottom: 10, letterSpacing: 1 }}>
                  {aiQuestions.filter((_, i) => aiAnswered[i] !== undefined).length}/{aiQuestions.length} ANSWERED
                </div>
                {aiQuestions.map((q, qi) => {
                  const answered = aiAnswered[qi];
                  const isCorrect = answered === q.correct;
                  return (
                    <div key={qi} className="card" style={{ borderLeft: answered !== undefined ? `3px solid ${isCorrect ? C.green : C.red}` : `3px solid ${C.border}` }}>
                      <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, marginBottom: 8 }}>Q{qi + 1}</div>
                      <div className="ai-q-text">{q.q}</div>
                      {q.options.map(opt => {
                        let cls = 'opt-btn';
                        if (answered !== undefined) {
                          if (opt === q.correct) cls += ' correct';
                          else if (opt === answered) cls += ' wrong';
                        }
                        return (
                          <button key={opt} className={cls} disabled={answered !== undefined} onClick={() => handleAiAnswer(qi, opt)}>
                            {opt === q.correct && answered !== undefined ? '✅ ' : opt === answered && answered !== q.correct ? '❌ ' : ''}{opt}
                          </button>
                        );
                      })}
                      {answered !== undefined && q.explanation && (
                        <div className="explanation-box">
                          {isCorrect ? <span style={{ color: C.green }}>✅ Correct!</span> : <span style={{ color: C.red }}>❌ Galat!</span>}
                          <br /><br />
                          <strong style={{ color: C.accent }}>Explanation:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
                {Object.keys(aiAnswered).length === aiQuestions.length && aiQuestions.length > 0 && (
                  <div className="card" style={{ textAlign: 'center', border: `2px solid ${C.accent}` }}>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>
                      {Object.values(aiAnswered).filter((a, i) => a === aiQuestions[i].correct).length >= 4 ? '🏆' : '📈'}
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: C.accent }}>
                      Result: {Object.values(aiAnswered).filter((a, i) => a === aiQuestions[i].correct).length}/{aiQuestions.length}
                    </div>
                    <div style={{ fontSize: 12, color: C.muted, marginTop: 4, marginBottom: 12 }}>
                      {Object.values(aiAnswered).filter((a, i) => a === aiQuestions[i].correct).length >= 4
                        ? 'Zabardast! Tu exam ready hai 🎉'
                        : 'Thodi aur practice karo — phir dobara try karo!'}
                    </div>
                    <button className="primary" onClick={generateAiQuestions}>🔄 Naye Questions Generate Karo</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
