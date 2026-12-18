/* Interactive, step-controlled diagrams. Each visual: an SVG whose elements carry data-s="1 3" (the steps where they are active),
   and an ordered list of step explanations. With no step selected, the whole diagram is shown. */
window.TLA_VISUALS = (function () {
  const box = (id, x, y, w, h, title, sub, s, k) =>
    `<g data-s="${s}" id="${id}"><rect class="vb${k ? ' k' : ''}" data-s="${s}" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>` +
    `<text class="vt b" x="${x + w / 2}" y="${y + (sub ? h / 2 - 3 : h / 2 + 5)}" text-anchor="middle">${title}</text>` +
    (sub ? `<text class="vt m" x="${x + w / 2}" y="${y + h / 2 + 15}" text-anchor="middle">${sub}</text>` : '') + `</g>`;
  const arrow = (d, s) => `<path class="va" data-s="${s}" d="${d}" marker-end="url(#ah)"/>`;
  const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="vh" d="M0 0L10 5L0 10z"/></marker></defs>`;
  const txt = (x, y, t, s, cls) => `<text class="vt ${cls || ''}"${s && s !== '0' ? ` data-s="${s}"` : ''} x="${x}" y="${y}" text-anchor="middle">${t}</text>`;

  const V = {};

  V.flow = {
    title: 'Request flow: from configuration to cloud API and back to state',
    vb: '0 0 760 430',
    svg:
      box('cfg', 20, 30, 150, 50, 'Configuration', '.tf files, modules', '1') +
      box('cli', 20, 125, 150, 50, 'Terraform CLI', 'terraform plan', '1') +
      box('st', 20, 245, 150, 60, 'State', 'via the backend', '5 9') +
      `<rect class="vb k" x="200" y="20" width="300" height="395" rx="14" data-s="2 3 4 5 6 7 8 9"/>` +
      txt(350, 46, 'Terraform Core', '2 3 4 5 6 7 8 9', 'b') +
      box('parse', 220, 62, 260, 46, 'Parse configuration', 'HCL → configuration tree', '2') +
      box('graph', 220, 122, 260, 46, 'Build dependency graph', 'check for cycles', '4') +
      box('cmp', 220, 182, 260, 46, 'Compare with state', 'after refresh', '5 6 7') +
      box('plan', 220, 242, 260, 46, 'Execution plan', '+  ~  -/+  -', '7') +
      box('apply', 220, 302, 260, 46, 'Apply walk', 'up to 10 nodes in parallel', '8 9') +
      box('reg', 560, 30, 180, 50, 'Registry', 'providers, modules', '3') +
      box('prov', 560, 140, 180, 64, 'Provider plugin', 'separate process', '3 6 7 8') +
      box('api', 560, 262, 180, 50, 'Cloud API', 'AWS, ARM, Google', '6 8') +
      box('res', 560, 355, 180, 50, 'Infrastructure', 'real objects', '8') +
      arrow('M95 80 V122', '1') + arrow('M170 150 H200 M200 85 H218', '1 2') +
      arrow('M170 275 H218', '5 9') +
      arrow('M650 80 V138', '3') +
      arrow('M480 170 H558', '3 6 7 8') + txt(519, 162, 'gRPC', '3 6 7 8', 'm') +
      arrow('M650 204 V260', '6 8') + arrow('M650 312 V353', '8'),
    steps: [
      'You run terraform plan. The CLI loads the configuration files and your CLI settings.',
      'Core parses HCL into a configuration tree, including every module.',
      'terraform init already downloaded the provider from the Registry. Core starts it as a separate process and asks for its schema over gRPC (GetProviderSchema), then configures it (ConfigureProvider).',
      'Core builds the dependency graph from references and depends_on, and fails on cycles.',
      'Core locks and reads the current state through the backend.',
      'Refresh: for each object, Core calls ReadResource and the provider reads the real values from the cloud API.',
      'Core compares configuration with refreshed state. The provider’s PlanResourceChange decides update or replace. The plan is shown for review.',
      'On apply, Core walks the graph and calls ApplyResourceChange; the provider calls the create, update or delete APIs.',
      'After each object finishes, Core writes the new state (serial + 1). When the run ends, the lock is released.'
    ]
  };

  V.lifecycle = (function () {
    const rows = [
      ['Not present', 'Not present', 'In config', '+ create'],
      ['Matches', 'Recorded', 'Argument changed', '~ update in place'],
      ['Matches', 'Recorded', 'Replace-forcing argument changed', '-/+ replace'],
      ['Exists', 'Recorded', 'Removed from config', '- destroy'],
      ['Changed by hand', 'Old values', 'Unchanged', 'refresh detects drift; plan restores']
    ];
    let s = `${txt(130, 30, 'Real world', '0', 'b')}${txt(300, 30, 'State', '0', 'b')}${txt(480, 30, 'Configuration', '0', 'b')}${txt(655, 30, 'Plan action', '0', 'b')}`;
    rows.forEach((r, i) => {
      const y = 48 + i * 62, st = String(i + 1);
      s += box('r' + i + 'a', 40, y, 180, 48, r[0], '', st) + box('r' + i + 'b', 230, y, 140, 48, r[1], '', st) +
        box('r' + i + 'c', 380, y, 200, 48, r[2], '', st) + box('r' + i + 'd', 590, y, 150, 48, r[3], '', st, true);
    });
    return {
      title: 'How a plan decides each action',
      vb: '0 0 760 360',
      svg: s,
      steps: [
        'The object is in the configuration but not in state, so it does not exist yet: Terraform plans + create.',
        'The object exists and is recorded. An argument the provider can change in place differs: ~ update in place.',
        'An argument the provider marks as replace-forcing (for example a database engine or a bucket name) changed: -/+ destroy and re-create. Check for data loss.',
        'The object is in state but no longer in configuration: - destroy. State remembers its dependencies so it is removed in the right order.',
        'Someone changed the object outside Terraform. Refresh reads the new values; a normal plan proposes to put the configuration back, a refresh-only plan records the change instead.'
      ]
    };
  })();

  V.graph = {
    title: 'Dependency graph execution order',
    vb: '0 0 760 330',
    svg:
      box('az', 60, 30, 230, 50, 'data.aws_availability_zones', 'wave 1', '1 5') +
      box('vpc', 450, 30, 200, 50, 'aws_vpc.main', 'wave 1', '1 5') +
      box('s0', 20, 140, 200, 50, 'aws_subnet.private[0]', 'wave 2', '2 4') +
      box('s1', 260, 140, 200, 50, 'aws_subnet.private[1]', 'wave 2', '2 4') +
      box('sg', 520, 140, 200, 50, 'aws_security_group.app', 'wave 2', '2 4') +
      box('rule', 470, 255, 280, 50, 'aws_vpc_security_group_ingress_rule', 'wave 3', '3') +
      arrow('M120 138 L160 82', '2') + arrow('M330 138 L220 82', '2') +
      arrow('M140 138 L500 82', '2') + arrow('M380 138 L520 82', '2') + arrow('M620 138 V82', '2') +
      arrow('M620 253 V192', '3'),
    steps: [
      'Wave 1: the VPC and the availability-zone lookup depend on nothing, so they start together.',
      'Wave 2: both subnets and the security group depend only on wave 1, so they run in parallel (up to 10 nodes at a time by default).',
      'Wave 3: the ingress rule references the security group, so it waits for it.',
      'Destroy runs the same edges in reverse: rule first, then subnets and the group.',
      'The VPC and the data source are last to go. The data source is only read, never destroyed.'
    ]
  };

  V.statemap = {
    title: 'How state maps configuration to real objects',
    vb: '0 0 760 300',
    svg:
      txt(130, 28, 'Configuration address', '0', 'b') + txt(390, 28, 'State entry', '0', 'b') + txt(640, 28, 'Real object', '0', 'b') +
      box('c1', 20, 50, 220, 56, 'terraform_data.service["api"]', '', '1 4') +
      box('c2', 20, 150, 220, 56, 'terraform_data.service["web"]', '', '1 5') +
      box('e1', 280, 50, 220, 56, 'id ce5542d6-…', 'attributes, dependencies', '2 4') +
      box('e2', 280, 150, 220, 56, 'id 5e114f9a-…', 'attributes, dependencies', '2 5') +
      box('o1', 540, 50, 200, 56, 'object ce5542d6-…', '', '3') +
      box('o2', 540, 150, 200, 56, 'object 5e114f9a-…', '', '3 5') +
      arrow('M240 78 H278', '2 4') + arrow('M240 178 H278', '2 5') + arrow('M500 78 H538', '3') + arrow('M500 178 H538', '3 5') +
      `<text class="vt m" data-s="5" x="390" y="250" text-anchor="middle">remove "web" from config → state still maps it → plan: destroy</text>` +
      `<text class="vt m" data-s="4" x="390" y="276" text-anchor="middle">lose the state file → no mapping → plan: create again</text>`,
    steps: [
      'Configuration names each object by address: type, name and index key.',
      'State records, for each address, the ID the provider returned plus every attribute and its dependencies.',
      'The ID points at the real object. This mapping is the main reason state exists.',
      'If the state file is lost, the mapping is gone: Terraform believes nothing exists and plans to create everything again.',
      'If you remove an address from configuration, state still maps it, so Terraform knows exactly which real object to destroy.'
    ]
  };

  V.lock = {
    title: 'Remote state locking',
    vb: '0 0 760 320',
    svg:
      box('a', 20, 40, 190, 60, 'Run A', 'pipeline: apply', '1 2 4 5') +
      box('b', 20, 200, 190, 60, 'Run B', 'engineer: plan', '3 6') +
      `<rect class="vb k" x="400" y="20" width="340" height="280" rx="14"/>` +
      txt(570, 48, 'Backend storage', '', 'b') +
      box('state', 430, 70, 280, 60, 'terraform.tfstate', 'serial 41 → 42', '2 4 6') +
      box('lk', 430, 170, 280, 60, 'Lock object', 'held by Run A', '1 3 5') +
      arrow('M210 60 C300 60 330 190 428 195', '1') +
      arrow('M210 80 C300 80 330 100 428 100', '2 4') +
      arrow('M210 225 C300 225 330 215 428 210', '3') +
      `<text class="vt" data-s="3" x="305" y="275" text-anchor="middle" style="fill:var(--bad)">Error acquiring the state lock</text>` +
      arrow('M210 240 C320 250 330 130 428 120', '6'),
    steps: [
      'Run A starts an apply and acquires the lock before touching state.',
      'Run A reads the current state (serial 41) and plans.',
      'Run B tries to acquire the lock and is refused with "Error acquiring the state lock", showing who holds it and since when.',
      'Run A applies and writes the new state: serial 42.',
      'Run A releases the lock.',
      'Run B retries, gets the lock, and reads serial 42, so it plans against the latest reality.'
    ]
  };

  function mount(fig, name) {
    const v = V[name];
    if (!v) { fig.remove(); return; }
    fig.className = 'vis';
    fig.innerHTML = `<svg viewBox="${v.vb}" role="img" aria-label="${v.title}">${defs}${v.svg}</svg>` +
      `<figcaption class="cap" aria-live="polite"></figcaption>` +
      `<div class="ctl"><button type="button" class="ghost" data-a="prev">Previous</button><button type="button" data-a="play">Play</button><button type="button" class="ghost" data-a="next">Next step</button><button type="button" class="ghost" data-a="all">Show all</button></div>` +
      `<ol>${v.steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
    const svg = fig.querySelector('svg'), cap = fig.querySelector('.cap'), lis = fig.querySelectorAll('ol li');
    const playBtn = fig.querySelector('[data-a=play]');
    let cur = 0, timer = null;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function show(n) {
      cur = n;
      svg.classList.toggle('stepping', n > 0);
      svg.querySelectorAll('[data-s]').forEach(el => el.classList.toggle('on', n > 0 && el.dataset.s.split(' ').includes(String(n))));
      lis.forEach((li, i) => li.classList.toggle('cur', i + 1 === n));
      cap.textContent = n ? `Step ${n} of ${v.steps.length}: ${v.steps[n - 1]}` : `${v.title}. Use Next step or Play to walk through it; the numbered list below explains every step.`;
    }
    function stop() { clearInterval(timer); timer = null; playBtn.textContent = 'Play'; }
    fig.querySelector('.ctl').addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.a; if (!a) return;
      if (a === 'next') { stop(); show(cur >= v.steps.length ? 1 : cur + 1); }
      if (a === 'prev') { stop(); show(cur <= 1 ? v.steps.length : cur - 1); }
      if (a === 'all') { stop(); show(0); }
      if (a === 'play') {
        if (timer) { stop(); return; }
        playBtn.textContent = 'Pause';
        show(cur >= v.steps.length || cur === 0 ? 1 : cur + 1);
        timer = setInterval(() => { if (cur >= v.steps.length) { stop(); return; } show(cur + 1); }, reduce ? 4500 : 3200);
      }
    });
    show(0);
  }
  return { mount, names: Object.keys(V) };
})();
