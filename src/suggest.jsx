/* The very last thing on the page: one small line for an idea. No account, no name. It grows as the visitor writes */
import { useEffect, useRef, useState } from 'react';
import { Icon, Rise, cx } from './ui.jsx';
import { suggest } from './cloud.js';
import { gesture } from './me.jsx';
import { sound } from './sound.js';

const MAX = 500, SAY = { busy: 'نرسله...', sent: 'وصل اقتراحك، شكراً لك.', short: 'اكتب اقتراحك أول.', full: 'وصلتنا اقتراحات كثيرة الحين. جرب بعد ساعة.', fail: 'ما قدرنا نرسله. تأكد من النت وجرب مرة ثانية.' };
export function Suggest({ hop }) {
  const [words, setWords] = useState(''), [st, setSt] = useState(''), box = useRef(null), t = useRef(0), left = MAX - words.length;
  useEffect(() => () => clearTimeout(t.current), []);
  /* as tall as its words, up to five lines */
  useEffect(() => { const e = box.current; e.style.height = 'auto'; e.style.height = e.scrollHeight + 'px'; }, [words]);
  const send = async e => {
    e.preventDefault(); if (st === 'busy') return; clearTimeout(t.current); const w = words.trim(); if (w.length < 3) { setSt('short'); box.current.focus(); return; }
    setSt('busy'); try { await suggest(w); setWords(''); setSt('sent'); sound.play('stamp'); gesture('nod'); hop(); t.current = setTimeout(() => setSt(''), 7000); } catch (x) { setSt(x.status === 429 ? 'full' : 'fail'); }
  };
  return <Rise as="form" className="suggest" onSubmit={send} data-st={st} noValidate>
    <label htmlFor="idea" className="sr-only">اقتراحك للموقع</label>
    <div className={cx('suggest-box', words.trim() && 'has')}>
      <textarea id="idea" ref={box} rows="1" maxLength={MAX} enterKeyHint="send" placeholder="عندك اقتراح للموقع؟ اكتبه هنا" value={words} aria-describedby="ideaSay" onChange={e => { setWords(e.target.value); if (st !== 'busy') setSt(''); }} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) send(e); }} />
      <button type="submit" className="press" aria-label="أرسل اقتراحك" aria-disabled={st === 'busy'} data-own><Icon n="send" /></button>
    </div>
    <p id="ideaSay" role="status">{SAY[st] || (left < 60 ? `باقي ${left} حرف` : '')}</p>
  </Rise>;
}
