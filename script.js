/* ai.quham — AEO scorer demo
   Pure vanilla JS, no fetch, no APIs. Deterministic per-URL via a small string hash.
*/
(() => {
  'use strict';

  // ---------- DOM ----------
  const form        = document.getElementById('scoreForm');
  const input       = document.getElementById('urlInput');
  const btn         = document.getElementById('scoreBtn');
  const btnLabel    = document.getElementById('scoreBtnLabel');

  const idleEl      = document.getElementById('idleState');
  const loadingEl   = document.getElementById('loadingState');
  const resultEl    = document.getElementById('resultState');
  const loadingUrl  = document.getElementById('loadingUrl');
  const logItems    = Array.from(document.querySelectorAll('.log-item'));

  const gauge       = document.getElementById('gauge');
  const scoreNum    = document.getElementById('scoreNum');
  const verdict     = document.getElementById('scoreVerdict');
  const blurb       = document.getElementById('scoreBlurb');
  const domainOut   = document.getElementById('resultDomain');
  const barsList    = document.getElementById('bars');
  const fixesList   = document.getElementById('fixes');

  const engGPT = document.getElementById('engGPT');
  const engCLD = document.getElementById('engCLD');
  const engGEM = document.getElementById('engGEM');
  const engPPX = document.getElementById('engPPX');

  const resetBtn   = document.getElementById('resetBtn');
  const suggestBtns = document.querySelectorAll('.suggest');

  // ---------- helpers ----------
  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seeded(seed) {
    // simple LCG; deterministic stream from seed
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 0xffffffff;
    };
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function normaliseUrl(raw) {
    let v = (raw || '').trim().toLowerCase();
    if (!v) return '';
    v = v.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
    return v;
  }

  function isQuhamEgg(domain) {
    return /^quham\.com($|\/)/.test(domain) || domain === '' || domain === 'ai.quham.com' || domain === 'quham.com';
  }

  // ---------- score computation ----------
  function computeScore(domain) {
    if (isQuhamEgg(domain)) {
      return {
        overall: 92,
        verdict: 'Eating its own dog food.',
        blurb: 'Schema clean, citations strong, FAQs deep. The only thing missing is a couple more long-form pieces — already on the roadmap.',
        bars: [
          { label: 'Schema markup',    score: 96 },
          { label: 'Content depth',    score: 88 },
          { label: 'Brand citations',  score: 91 },
          { label: 'FAQ coverage',     score: 94 },
        ],
        fixes: [
          'Publish two more comparison-style long-reads to lift content depth from "good" to "obvious".',
          'Tighten the &lt;Person&gt; schema with sameAs links to GitHub, LinkedIn, and X to harden author authority.',
          'You\'re already winning. Stop reading this and go ship something.',
        ],
        engines: { gpt: 95, cld: 94, gem: 86, ppx: 90 },
      };
    }

    const seed = hash(domain || 'unknown');
    const rnd = seeded(seed);

    // overall in [22, 84]
    const overall = 22 + Math.floor(rnd() * 63);

    // sub-scores roughly correlated with overall, ±18
    const wobble = () => clamp(overall + Math.floor((rnd() - 0.5) * 36), 8, 96);
    const subs = {
      schema:    wobble(),
      content:   wobble(),
      citations: wobble(),
      faq:       wobble(),
    };

    // engines — slightly different per platform
    const engines = {
      gpt: clamp(overall + Math.floor((rnd() - 0.5) * 18), 5, 99),
      cld: clamp(overall + Math.floor((rnd() - 0.5) * 18), 5, 99),
      gem: clamp(overall + Math.floor((rnd() - 0.5) * 18), 5, 99),
      ppx: clamp(overall + Math.floor((rnd() - 0.5) * 18), 5, 99),
    };

    // verdict + blurb tier
    let verdict, blurb;
    if (overall < 35) {
      verdict = 'Largely invisible to AI engines.';
      blurb = 'When buyers ask Claude or ChatGPT for recommendations in your category, your name almost certainly does not come up. Fixable in weeks, not months.';
    } else if (overall < 55) {
      verdict = 'Patchy. Citable on a good day.';
      blurb = 'You show up some of the time, on some prompts, on some engines. The fix is mostly structural — schema and citation hygiene before any new content.';
    } else if (overall < 75) {
      verdict = 'Solid base, missed wins.';
      blurb = 'You\'re on the leaderboard. The remaining points are about depth — long-form content that LLMs love to quote, plus tighter FAQ coverage on the pages that close revenue.';
    } else {
      verdict = 'Strong. A few sharp edges left.';
      blurb = 'Engines already cite you. The work from here is incremental: tighten author markup, refresh thin pages, and add comparison content where competitors currently win.';
    }

    // build bars (ordered by weakest first — that's the priority list)
    const bars = [
      { label: 'Schema markup',    score: subs.schema    },
      { label: 'Content depth',    score: subs.content   },
      { label: 'Brand citations',  score: subs.citations },
      { label: 'FAQ coverage',     score: subs.faq       },
    ];

    // fixes — pick 3 templated suggestions targeting the lowest 2-3 bars
    const sortedWeak = [...bars].sort((a, b) => a.score - b.score);
    const fixPool = {
      'Schema markup': [
        'Add FAQPage schema to your top 3 service pages — it\'s the single highest-leverage fix on this site.',
        'Mark up author bylines with &lt;Person&gt; schema and sameAs links. LLMs lean on this for trust.',
        'Implement Organization + LocalBusiness schema sitewide. Right now you\'re a ghost to structured-data crawlers.',
      ],
      'Content depth': [
        'Publish a long-form comparison page (you vs. the 2 alternatives buyers Google). LLMs love a clean comparison.',
        'Replace 2-3 thin service pages with 1,500-word definitive answers. Depth beats breadth every time.',
        'Add a "How we work" page with concrete numbers and timelines. Engines quote specifics, not adjectives.',
      ],
      'Brand citations': [
        'Get listed on the 5 directories your category buyers actually read. Backlinks aren\'t the goal — co-citation is.',
        'Pitch one guest post per quarter to publications LLMs already trust. Two well-placed quotes beat fifty mentions.',
        'Encourage existing customers to leave reviews on G2 / Capterra / Trustpilot — these surface in answer engines disproportionately.',
      ],
      'FAQ coverage': [
        'Audit your top 20 product pages and add an FAQ block answering the 3 most-Googled questions for each.',
        'Convert your sales-call objections into FAQ entries. The questions buyers actually ask are the ones LLMs surface.',
        'Add a single, well-marked-up "Pricing FAQ" page. Engines route a surprising amount of traffic through it.',
      ],
    };
    const fixes = sortedWeak.slice(0, 3).map((b, i) => {
      const pool = fixPool[b.label];
      return pool[(seed + i) % pool.length];
    });

    return { overall, verdict, blurb, bars, fixes, engines };
  }

  // ---------- render ----------
  function setState(state) {
    idleEl.classList.toggle('hidden', state !== 'idle');
    loadingEl.classList.toggle('hidden', state !== 'loading');
    resultEl.classList.toggle('hidden', state !== 'result');
  }

  function resetLog() {
    logItems.forEach(li => {
      li.classList.remove('running', 'done');
      li.querySelector('.log-time').textContent = '';
    });
  }

  function setBtnRunning(running) {
    btn.disabled = running;
    btnLabel.textContent = running ? 'Scanning…' : 'Score it';
  }

  function animateNumber(el, to, duration = 1100) {
    const from = 0;
    const start = performance.now();
    function tick(now) {
      const t = clamp((now - start) / duration, 0, 1);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (to - from) * eased);
      el.textContent = val;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = to;
    }
    requestAnimationFrame(tick);
  }

  function renderResult(domain, data) {
    domainOut.textContent = domain || 'unknown';
    verdict.textContent = data.verdict;
    blurb.textContent = data.blurb;

    // gauge ring + number
    requestAnimationFrame(() => {
      gauge.style.setProperty('--p', data.overall);
    });
    animateNumber(scoreNum, data.overall);

    // engine chips
    engGPT.textContent = data.engines.gpt;
    engCLD.textContent = data.engines.cld;
    engGEM.textContent = data.engines.gem;
    engPPX.textContent = data.engines.ppx;

    // bars
    barsList.innerHTML = '';
    data.bars.forEach((b, i) => {
      const li = document.createElement('li');
      li.className = 'fade-up fade-up-delay-' + Math.min(i + 1, 4);
      li.innerHTML = `
        <div class="flex items-baseline justify-between">
          <span class="font-mono text-[12px] text-white/70 uppercase tracking-[0.12em]">${b.label}</span>
          <span class="font-mono text-[12px] tabular-nums text-white">${b.score}<span class="text-white/35"> / 100</span></span>
        </div>
        <div class="bar-track mt-1.5"><span class="bar-fill"></span></div>
      `;
      barsList.appendChild(li);
      // animate fill in next frame so transition fires
      requestAnimationFrame(() => {
        const fill = li.querySelector('.bar-fill');
        fill.style.width = b.score + '%';
      });
    });

    // fixes
    fixesList.innerHTML = '';
    data.fixes.forEach((f, i) => {
      const li = document.createElement('li');
      li.className = 'fade-up fade-up-delay-' + Math.min(i + 2, 4) + ' flex gap-3';
      li.innerHTML = `
        <span class="mt-[7px] h-1.5 w-1.5 rounded-full bg-accent-500 shrink-0"></span>
        <span>${f}</span>
      `;
      fixesList.appendChild(li);
    });
  }

  // ---------- the run ----------
  async function runScan(rawValue) {
    const domain = normaliseUrl(rawValue);
    loadingUrl.textContent = domain || 'unknown.tld';

    setState('loading');
    setBtnRunning(true);
    resetLog();

    const stages = [
      { ms: 380, label: 'Fetching page' },
      { ms: 480, label: 'Querying ChatGPT' },
      { ms: 460, label: 'Querying Claude' },
      { ms: 460, label: 'Querying Perplexity' },
    ];

    let elapsed = 0;
    for (let i = 0; i < stages.length; i++) {
      logItems[i].classList.add('running');
      // running tick — show estimated time as it goes
      const startMs = performance.now();
      await new Promise(r => setTimeout(r, stages[i].ms));
      const tookMs = Math.round(performance.now() - startMs);
      elapsed += tookMs;
      logItems[i].classList.remove('running');
      logItems[i].classList.add('done');
      logItems[i].querySelector('.log-time').textContent = (tookMs / 1000).toFixed(2) + 's';
    }

    const data = computeScore(domain);
    renderResult(domain, data);

    setBtnRunning(false);
    setState('result');
    // animate result block in
    resultEl.classList.add('fade-up');

    // scroll into view if user submitted from far away (mobile)
    if (window.matchMedia('(max-width: 768px)').matches) {
      resultEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function reset() {
    resultEl.classList.remove('fade-up');
    setState('idle');
    btnLabel.textContent = 'Score it';
    btn.disabled = false;
    input.focus();
  }

  // ---------- wire up ----------
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runScan(input.value);
  });

  resetBtn.addEventListener('click', reset);

  suggestBtns.forEach(b => {
    b.addEventListener('click', () => {
      input.value = b.dataset.url;
      runScan(b.dataset.url);
    });
  });

  // Allow Enter on focus even without submit button (mobile)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      form.requestSubmit();
    }
  });

})();
