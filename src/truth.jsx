/* «صح ولا غلط؟»: one saying at a time, on a small flat deck of cards. The visitor guesses, the person at the bottom nods or shakes his head, and the answer opens with its source. */
import { useEffect, useRef, useState } from 'react';
import { Icon, Rise, calm, cx } from './ui.jsx';
import { sayings } from './text.js';
import { gesture } from './me.jsx';
import { sound } from './sound.js';

const Answer = ({ q, right, next, go }) => <div className="truth-answer">
  <p className="truth-said"><b>{right === false ? 'لا، ' : 'صدقت، '}{q[1] ? 'صح.' : 'غلط.'}</b> {q[2]}</p>
  <div className="truth-foot"><a href={q[4]} target="_blank" rel="noopener noreferrer" className="link">{q[3]}</a><button ref={go} type="button" className="second press" onClick={next}>اللي بعدها</button></div>
</div>;

/* a wrong saying gets crossed out, a right one gets underlined */
const Saying = ({ q, i, n, v, head }) => <h3 ref={head} tabIndex={-1} data-v={v === null ? undefined : q[1]}><i className="truth-n" aria-hidden="true">{i + 1} من {n}</i><span>{q[0]}</span></h3>;

export function Truth({ habit }) {
  const list = sayings(habit), n = list.length, [at, setAt] = useState(0), [said, setSaid] = useState(null), [hits, setHits] = useState(0), [gone, setGone] = useState(null), from = useRef(['50%', '80%']), go = useRef(null), head = useRef(null), moved = useRef(false), t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const say = v => e => {
    const r = e.currentTarget.getBoundingClientRect(), c = e.currentTarget.closest('.truth-card').getBoundingClientRect(); from.current = [`${r.left + r.width / 2 - c.left}px`, `${r.top + r.height / 2 - c.top}px`];
    setSaid(v); if (v === !!list[at][1]) setHits(hits + 1); gesture(list[at][1] ? 'nod' : 'shake'); sound.play('tap'); moved.current = true;
  };
  const next = () => { clearTimeout(t.current); if (!calm()) { setGone({ at, said, from: from.current }); t.current = setTimeout(() => setGone(null), 460); } setSaid(null); setAt(at + 1); };
  useEffect(() => { if (!moved.current) return; const e = said === null ? head.current : go.current; if (e) e.focus({ preventScroll: true }); }, [said, at]);
  const face = (i, v, live) => { const q = list[i], w = live ? from.current : gone.from; return <>
    <Saying q={q} i={i} n={n} v={v} head={live ? head : null} />
    {v === null ? <div className="truth-pick"><button type="button" className="press yes" onClick={say(true)}><Icon n="check" />صح</button><button type="button" className="press" onClick={say(false)}><Icon n="close" />غلط</button></div>
      : <><i className="truth-wipe" data-yes={q[1]} style={{ '--x': w[0], '--y': w[1] }} /><Answer q={q} right={v === !!q[1]} next={live ? next : undefined} go={live ? go : null} /></>}
  </>; };
  return <section className="faq" id="faq" aria-labelledby="faqTitle">
    <Rise className="faq-head"><h2 id="faqTitle">صح ولا غلط؟<i className="knot side phone-only" data-k="go" data-n="faq" /></h2><p className="lead">كلام نسمعه كل يوم. خمّن، وبعدها شوف الجواب.</p></Rise>
    <div className="faq-list">
      <i className="knot wide-only" data-k="go" data-n="faqTop" />
      <Rise className="deck" data-left={n - at}>
        <div className="truth-size" aria-hidden="true">{list.map((q, i) => <div key={i} className="truth-card"><Saying q={q} i={i} n={n} v={null} /><Answer q={q} /></div>)}</div>
        <div className={cx('truth-card', at > 0 && 'up')} key={at} role="group" aria-label={at < n ? `${at + 1} من ${n}` : 'النتيجة'}>
          {at < n ? face(at, said, true)
            : <div className="truth-end"><h3 ref={head} tabIndex={-1}>عرفت {hits} من {n}</h3><p>{hits === n ? 'ما فاتك شي. قلها للي حولك.' : 'واللي فاتك صرت تعرفه. قله للي حولك.'}</p><button type="button" className="second press" onClick={() => { setAt(0); setHits(0); }}>من جديد</button></div>}
        </div>
        {gone && <div className="truth-card leave" aria-hidden="true" inert>{face(gone.at, gone.said, false)}</div>}
      </Rise>
      <i className="knot out wide-only" data-k="go" data-n="faqOut" data-rest="0" />
    </div>
  </section>;
}
