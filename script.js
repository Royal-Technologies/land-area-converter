(() => {
    'use strict';

    const THEME_KEY = 'rt-land-area-converter-theme';
    const $ = (id) => document.getElementById(id);

    // Base unit: Square Feet (sq ft)
    const SQFT_PER_SHOTOK = 435.6;
    const SQFT_PER_SQM = 10.763910416709722;

    function getUnits() {
        const kaniDec = Number($('kaniMode').value) || 120;
        return [
            { id: 'shotok', en: 'Shotok / Decimal', bn: 'শতক / ডিসিমেল', sqft: SQFT_PER_SHOTOK },
            { id: 'katha', en: 'Katha', bn: 'কাঠা', sqft: 720 },
            { id: 'bigha', en: 'Bigha (20 Katha)', bn: 'বিঘা', sqft: 14400 },
            { id: 'acre', en: 'Acre (100 Shotok)', bn: 'একর', sqft: 43560 },
            { id: 'kani', en: `Kani (${kaniDec} Dec)`, bn: `কানি (${kaniDec} শতক)`, sqft: kaniDec * SQFT_PER_SHOTOK },
            { id: 'gonda', en: 'Gonda (2 Dec)', bn: 'গণ্ডা', sqft: 2 * SQFT_PER_SHOTOK },
            { id: 'kora', en: 'Kora (0.5 Dec)', bn: 'কড়া', sqft: 0.5 * SQFT_PER_SHOTOK },
            { id: 'ojutangsho', en: 'Ojutangsho (0.01 Dec)', bn: 'অযুতাংশ', sqft: 0.01 * SQFT_PER_SHOTOK },
            { id: 'hectare', en: 'Hectare', bn: 'হেক্টর', sqft: 10000 * SQFT_PER_SQM },
            { id: 'sqft', en: 'Square Feet', bn: 'বর্গফুট', sqft: 1 },
            { id: 'sqm', en: 'Square Meters', bn: 'বর্গমিটার', sqft: SQFT_PER_SQM },
            { id: 'sqyd', en: 'Square Yards / Goj', bn: 'বর্গগজ', sqft: 9 },
            { id: 'sqlink', en: 'Square Links', bn: 'বর্গলিঙ্ক', sqft: 0.4356 },
            { id: 'sqchain', en: 'Square Chains', bn: 'বর্গচেইন', sqft: 4356 }
        ];
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function fmt(n, maxDec = 4) {
        if (!Number.isFinite(n)) return '0';
        if (n === 0) return '0';
        if (Math.abs(n) < 0.0001) return n.toExponential(3);
        return Number(n.toFixed(maxDec)).toLocaleString('en-US', { maximumFractionDigits: maxDec });
    }

    let toastTimer = null;
    function showToast(msg) {
        const el = $('toast');
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
    }

    async function copyText(text, msg = 'Copied summary!') {
        try {
            await navigator.clipboard.writeText(text);
        } catch (_) {
            const ta = document.createElement('textarea');
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
        }
        showToast(msg);
    }

    // Theme
    function applyTheme(t) {
        const theme = t === 'dark' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        const icon = $('themeToggle').querySelector('.theme-icon');
        if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
        try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
    }

    function initTheme() {
        let saved = null;
        try { saved = localStorage.getItem(THEME_KEY); } catch (_) {}
        if (!saved && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) saved = 'dark';
        applyTheme(saved || 'light');
        $('themeToggle').addEventListener('click', () => {
            applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
        });
    }

    // Tabs
    function initTabs() {
        document.querySelectorAll('.tool-tab').forEach((btn) => {
            btn.addEventListener('click', () => {
                const t = btn.dataset.tab;
                document.querySelectorAll('.tool-tab').forEach((b) => {
                    b.classList.toggle('active', b === btn);
                    b.setAttribute('aria-selected', String(b === btn));
                });
                document.querySelectorAll('.tab-panel').forEach((p) => {
                    const active = p.id === `panel-${t}`;
                    p.classList.toggle('active', active);
                    p.hidden = !active;
                });
            });
        });
    }

    // =========================================================
    // 1. UNIT CONVERTER
    // =========================================================
    function populateUnitSelect() {
        const prev = $('convUnit').value || 'shotok';
        const units = getUnits();
        $('convUnit').innerHTML = units.map((u) =>
            `<option value="${u.id}">${escapeHtml(u.en)} (${escapeHtml(u.bn)})</option>`
        ).join('');
        $('convUnit').value = prev;
    }

    function renderConverter() {
        const units = getUnits();
        const val = Math.max(0, Number($('convValue').value) || 0);
        const unitId = $('convUnit').value || 'shotok';
        const source = units.find((u) => u.id === unitId) || units[0];
        const totalSqft = val * source.sqft;

        $('convGrid').innerHTML = units.map((u) => {
            const converted = totalSqft / u.sqft;
            return `
                <div class="unit-card ${u.id === source.id ? 'source' : ''}">
                    <div class="unit-label">${escapeHtml(u.en)}</div>
                    <div class="unit-bn">${escapeHtml(u.bn)}</div>
                    <div class="unit-val">${fmt(converted, u.id === 'sqft' ? 2 : 4)}</div>
                </div>
            `;
        }).join('');

        renderRefTable();
    }

    function renderRefTable() {
        const units = getUnits();
        $('refTableBody').innerHTML = units.map((u) => `
            <tr>
                <td><strong>${escapeHtml(u.en)}</strong> <span class="muted">(${escapeHtml(u.bn)})</span></td>
                <td class="mono">${fmt(u.sqft, 3)}</td>
                <td class="mono">${fmt(u.sqft / SQFT_PER_SHOTOK, 4)}</td>
                <td class="mono">${fmt(u.sqft / SQFT_PER_SQM, 4)}</td>
            </tr>
        `).join('');
    }

    // =========================================================
    // 2. PLOT AREA CALCULATOR
    // =========================================================
    let currentShape = 'quad';
    const plotInputs = { a: 60, b: 40, c: 55, d: 42, diag: 70, len: 60, wid: 40, s1: 50, s2: 40, s3: 60 };

    function toFeet(val, unit) {
        if (unit === 'm') return val * 3.280839895;
        if (unit === 'yd') return val * 3;
        return val;
    }

    function heron(a, b, c) {
        if (a <= 0 || b <= 0 || c <= 0) return null;
        if (a + b <= c || a + c <= b || b + c <= a) return null;
        const s = (a + b + c) / 2;
        return Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
    }

    function renderPlotFields() {
        const box = $('plotFields');
        let fields = [];
        if (currentShape === 'quad') {
            fields = [
                { k: 'a', label: 'North / Side A (উত্তর বাহু)' },
                { k: 'c', label: 'South / Side C (দক্ষিণ বাহু)' },
                { k: 'b', label: 'East / Side B (পূর্ব বাহু)' },
                { k: 'd', label: 'West / Side D (পশ্চিম বাহু)' },
                { k: 'diag', label: 'Diagonal AC (কর্ণ, ঐচ্ছিক / Exact)' }
            ];
            $('plotHint').textContent = 'Enter all 4 sides. Add a Diagonal (AC) for exact triangulation via Heron’s formula.';
        } else if (currentShape === 'rect') {
            fields = [
                { k: 'len', label: 'Length (দৈর্ঘ্য)' },
                { k: 'wid', label: 'Width (প্রস্থ)' }
            ];
            $('plotHint').textContent = 'Exact calculation for rectangular or square plots (Length × Width).';
        } else {
            fields = [
                { k: 's1', label: 'Side A (১ম বাহু)' },
                { k: 's2', label: 'Side B (২য় বাহু)' },
                { k: 's3', label: 'Side C (৩য় বাহু)' }
            ];
            $('plotHint').textContent = 'Calculated using Heron’s formula from the 3 side lengths.';
        }

        box.innerHTML = fields.map((f) => `
            <div class="field">
                <label for="pf-${f.k}">${escapeHtml(f.label)}</label>
                <input type="number" id="pf-${f.k}" class="text-input" value="${plotInputs[f.k]}" min="0" step="any">
            </div>
        `).join('');

        fields.forEach((f) => {
            $(`pf-${f.k}`).addEventListener('input', (e) => {
                plotInputs[f.k] = Number(e.target.value) || 0;
                calculatePlot();
            });
        });
    }

    function areaCardHtml(title, sqft, accurate = false) {
        return `
            <div class="method-card ${accurate ? 'accurate' : ''}">
                <h3>${escapeHtml(title)}</h3>
                <div class="mini-grid">
                    <div class="mini-stat"><span>Shotok / Decimal (শতক)</span><strong>${fmt(sqft / SQFT_PER_SHOTOK, 3)}</strong></div>
                    <div class="mini-stat"><span>Katha (কাঠা)</span><strong>${fmt(sqft / 720, 3)}</strong></div>
                    <div class="mini-stat"><span>Bigha (বিঘা)</span><strong>${fmt(sqft / 14400, 4)}</strong></div>
                    <div class="mini-stat"><span>Acre (একর)</span><strong>${fmt(sqft / 43560, 4)}</strong></div>
                    <div class="mini-stat"><span>Sq Ft (বর্গফুট)</span><strong>${fmt(sqft, 2)}</strong></div>
                    <div class="mini-stat"><span>Sq Meters (বর্গমিটার)</span><strong>${fmt(sqft / SQFT_PER_SQM, 2)}</strong></div>
                </div>
            </div>
        `;
    }

    function drawPlotSvg(unit) {
        const svg = $('plotSvg');
        const u = unit === 'm' ? 'm' : (unit === 'yd' ? 'yd' : 'ft');
        if (currentShape === 'rect') {
            svg.innerHTML = `
                <rect x="55" y="45" width="210" height="130" rx="4" fill="rgba(29,78,216,0.12)" stroke="#1d4ed8" stroke-width="2.5"/>
                <text x="160" y="34" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">Length: ${fmt(plotInputs.len, 2)} ${u}</text>
                <text x="160" y="198" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">Length: ${fmt(plotInputs.len, 2)} ${u}</text>
                <text x="160" y="116" text-anchor="middle" fill="#1d4ed8" font-size="12" font-weight="600">Width: ${fmt(plotInputs.wid, 2)} ${u}</text>
            `;
        } else if (currentShape === 'tri') {
            svg.innerHTML = `
                <polygon points="50,180 270,180 140,40" fill="rgba(5,150,105,0.12)" stroke="#059669" stroke-width="2.5"/>
                <text x="80" y="102" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">A: ${fmt(plotInputs.s1, 1)} ${u}</text>
                <text x="220" y="102" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">B: ${fmt(plotInputs.s2, 1)} ${u}</text>
                <text x="160" y="200" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">C: ${fmt(plotInputs.s3, 1)} ${u}</text>
            `;
        } else {
            const hasDiag = plotInputs.diag > 0;
            svg.innerHTML = `
                <polygon points="62,48 258,36 276,176 44,186" fill="rgba(29,78,216,0.12)" stroke="#1d4ed8" stroke-width="2.5"/>
                ${hasDiag ? '<line x1="62" y1="48" x2="276" y2="176" stroke="#059669" stroke-width="2" stroke-dasharray="6,4"/>' : ''}
                <text x="160" y="28" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">A (N): ${fmt(plotInputs.a, 1)} ${u}</text>
                <text x="160" y="204" text-anchor="middle" fill="currentColor" font-size="12" font-weight="600">C (S): ${fmt(plotInputs.c, 1)} ${u}</text>
                <text x="280" y="110" text-anchor="middle" fill="currentColor" font-size="11" font-weight="600" transform="rotate(90 280 110)">B (E): ${fmt(plotInputs.b, 1)} ${u}</text>
                <text x="36" y="118" text-anchor="middle" fill="currentColor" font-size="11" font-weight="600" transform="rotate(-90 36 118)">D (W): ${fmt(plotInputs.d, 1)} ${u}</text>
                ${hasDiag ? `<text x="168" y="106" text-anchor="middle" fill="#059669" font-size="11" font-weight="700">Diag: ${fmt(plotInputs.diag, 1)} ${u}</text>` : ''}
            `;
        }
    }

    let lastPlotSummary = '';
    function calculatePlot() {
        const unit = $('plotUnit').value;
        drawPlotSvg(unit);
        const out = $('plotResults');
        const note = $('plotMethodNote');

        if (currentShape === 'rect') {
            const area = toFeet(plotInputs.len, unit) * toFeet(plotInputs.wid, unit);
            out.innerHTML = areaCardHtml('Rectangle Area (আয়তক্ষেত্র ক্ষেত্রফল)', area, true);
            note.textContent = `Exact: ${fmt(area, 2)} sq ft (${fmt(area / SQFT_PER_SHOTOK, 3)} Shotok)`;
            lastPlotSummary = `Rectangle Plot (${plotInputs.len} × ${plotInputs.wid} ${unit}): ${fmt(area / SQFT_PER_SHOTOK, 3)} Shotok | ${fmt(area / 720, 3)} Katha | ${fmt(area, 2)} sq ft`;
        } else if (currentShape === 'tri') {
            const area = heron(toFeet(plotInputs.s1, unit), toFeet(plotInputs.s2, unit), toFeet(plotInputs.s3, unit));
            if (area === null) {
                out.innerHTML = '<div class="method-card"><h3>Invalid Triangle</h3><p class="muted">The sum of any two sides must be greater than the third side.</p></div>';
                note.textContent = '';
                lastPlotSummary = '';
            } else {
                out.innerHTML = areaCardHtml("Triangle Area — Heron's Formula", area, true);
                note.textContent = `Exact via Heron's formula: ${fmt(area, 2)} sq ft`;
                lastPlotSummary = `Triangle Plot (${plotInputs.s1}, ${plotInputs.s2}, ${plotInputs.s3} ${unit}): ${fmt(area / SQFT_PER_SHOTOK, 3)} Shotok | ${fmt(area / 720, 3)} Katha | ${fmt(area, 2)} sq ft`;
            }
        } else {
            const A = toFeet(plotInputs.a, unit);
            const B = toFeet(plotInputs.b, unit);
            const C = toFeet(plotInputs.c, unit);
            const D = toFeet(plotInputs.d, unit);
            const avgArea = ((A + C) / 2) * ((B + D) / 2);
            let html = areaCardHtml('Average Opposite Sides (গড় পদ্ধতি — Approximate)', avgArea, false);
            let summary = `4-Side Plot (Avg method): ${fmt(avgArea / SQFT_PER_SHOTOK, 3)} Shotok | ${fmt(avgArea / 720, 3)} Katha | ${fmt(avgArea, 2)} sq ft`;

            if (plotInputs.diag > 0) {
                const E = toFeet(plotInputs.diag, unit);
                const t1 = heron(A, B, E);
                const t2 = heron(C, D, E);
                if (t1 !== null && t2 !== null) {
                    const exactArea = t1 + t2;
                    html += areaCardHtml("Exact Triangulation (কর্ণ পদ্ধতি — Heron's)", exactArea, true);
                    const diff = Math.abs(avgArea - exactArea);
                    note.textContent = `Difference between Average and Exact method: ${fmt(diff, 2)} sq ft (${fmt(diff / SQFT_PER_SHOTOK, 4)} Shotok)`;
                    summary += `\nExact (Diagonal ${plotInputs.diag} ${unit}): ${fmt(exactArea / SQFT_PER_SHOTOK, 3)} Shotok | ${fmt(exactArea / 720, 3)} Katha | ${fmt(exactArea, 2)} sq ft`;
                } else {
                    html += '<div class="method-card"><h3>Invalid Diagonal</h3><p class="muted">Diagonal length does not form valid triangles with the given sides.</p></div>';
                    note.textContent = '';
                }
            } else {
                note.textContent = 'Tip: Enter a Diagonal (AC) for exact triangulation area.';
            }
            out.innerHTML = html;
            lastPlotSummary = summary;
        }
    }

    // =========================================================
    // 3. HISYA / SHARE CALCULATOR
    // =========================================================
    const TOTAL_TIL = 16 * 20 * 4 * 3 * 20; // 76,800 til = 16 ana
    const shareOwners = [
        { name: 'Owner 1 (মালিক ১)', pct: 50 },
        { name: 'Owner 2 (মালিক ২)', pct: 30 },
        { name: 'Owner 3 (মালিক ৩)', pct: 20 }
    ];

    function getTotalHisyaSqft() {
        const val = Math.max(0, Number($('hisyaTotal').value) || 0);
        const unitId = $('hisyaUnit').value;
        const unit = getUnits().find((u) => u.id === unitId) || getUnits()[0];
        return val * unit.sqft;
    }

    function renderAgkkt() {
        const ana = Math.max(0, Number($('inAna').value) || 0);
        const gonda = Math.max(0, Number($('inGonda').value) || 0);
        const kora = Math.max(0, Number($('inKora').value) || 0);
        const kranti = Math.max(0, Number($('inKranti').value) || 0);
        const til = Math.max(0, Number($('inTil').value) || 0);

        const tilCount = (((ana * 20 + gonda) * 4 + kora) * 3 + kranti) * 20 + til;
        const ratio = tilCount / TOTAL_TIL;
        const sqft = getTotalHisyaSqft() * ratio;

        $('agkktResult').innerHTML = `
            <div class="unit-card source">
                <div class="unit-label">Share Fraction (অংশ)</div>
                <div class="unit-val">${fmt(ratio, 6)}</div>
                <div class="unit-bn">${fmt(ratio * 100, 3)}% of total</div>
            </div>
            <div class="unit-card">
                <div class="unit-label">Shotok / Decimal (শতক)</div>
                <div class="unit-val">${fmt(sqft / SQFT_PER_SHOTOK, 4)}</div>
            </div>
            <div class="unit-card">
                <div class="unit-label">Katha (কাঠা)</div>
                <div class="unit-val">${fmt(sqft / 720, 4)}</div>
            </div>
            <div class="unit-card">
                <div class="unit-label">Bigha (বিঘা)</div>
                <div class="unit-val">${fmt(sqft / 14400, 4)}</div>
            </div>
            <div class="unit-card">
                <div class="unit-label">Square Feet (বর্গফুট)</div>
                <div class="unit-val">${fmt(sqft, 2)}</div>
            </div>
        `;
    }

    function renderShareList() {
        const totalSqft = getTotalHisyaSqft();
        const list = $('shareList');
        list.innerHTML = shareOwners.map((o, idx) => {
            const shareSqft = totalSqft * (o.pct / 100);
            return `
                <div class="share-row">
                    <input type="text" class="text-input" data-k="name" data-idx="${idx}" value="${escapeHtml(o.name)}">
                    <input type="number" class="text-input" data-k="pct" data-idx="${idx}" value="${o.pct}" min="0" max="100" step="any" title="Percentage">
                    <div class="share-out">${fmt(shareSqft / SQFT_PER_SHOTOK, 3)} শতক &bull; ${fmt(shareSqft / 720, 3)} কাঠা &bull; ${fmt(shareSqft, 1)} sq ft</div>
                    <button type="button" class="btn btn-ghost btn-xs" data-del="${idx}" ${shareOwners.length <= 1 ? 'disabled' : ''}>✕</button>
                </div>
            `;
        }).join('');

        const totalPct = shareOwners.reduce((s, o) => s + (Number(o.pct) || 0), 0);
        const rem = 100 - totalPct;
        const prog = $('shareProgress');
        if (Math.abs(rem) < 0.001) {
            prog.textContent = `Total Allocated: 100% — Exact balance!`;
            prog.style.background = 'var(--ok-soft)';
            prog.style.color = 'var(--ok)';
        } else if (rem > 0) {
            prog.textContent = `Total Allocated: ${fmt(totalPct, 2)}% • Remaining: ${fmt(rem, 2)}%`;
            prog.style.background = 'var(--warn-soft)';
            prog.style.color = 'var(--warn)';
        } else {
            prog.textContent = `Total Allocated: ${fmt(totalPct, 2)}% — Exceeds 100% by ${fmt(-rem, 2)}%!`;
            prog.style.background = 'rgba(220,38,38,0.12)';
            prog.style.color = 'var(--danger)';
        }

        list.querySelectorAll('input').forEach((inp) => {
            inp.addEventListener('input', () => {
                const idx = Number(inp.dataset.idx);
                if (inp.dataset.k === 'name') shareOwners[idx].name = inp.value;
                else {
                    shareOwners[idx].pct = Number(inp.value) || 0;
                    // Update output text without losing input focus
                    const row = inp.closest('.share-row');
                    const shareSqft = getTotalHisyaSqft() * (shareOwners[idx].pct / 100);
                    row.querySelector('.share-out').textContent = `${fmt(shareSqft / SQFT_PER_SHOTOK, 3)} শতক • ${fmt(shareSqft / 720, 3)} কাঠা • ${fmt(shareSqft, 1)} sq ft`;
                    const tp = shareOwners.reduce((s, o) => s + (Number(o.pct) || 0), 0);
                    const r = 100 - tp;
                    if (Math.abs(r) < 0.001) {
                        prog.textContent = 'Total Allocated: 100% — Exact balance!';
                        prog.style.background = 'var(--ok-soft)';
                        prog.style.color = 'var(--ok)';
                    } else if (r > 0) {
                        prog.textContent = `Total Allocated: ${fmt(tp, 2)}% • Remaining: ${fmt(r, 2)}%`;
                        prog.style.background = 'var(--warn-soft)';
                        prog.style.color = 'var(--warn)';
                    } else {
                        prog.textContent = `Total Allocated: ${fmt(tp, 2)}% — Exceeds 100% by ${fmt(-r, 2)}%!`;
                        prog.style.background = 'rgba(220,38,38,0.12)';
                        prog.style.color = 'var(--danger)';
                    }
                }
            });
        });
        list.querySelectorAll('[data-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
                shareOwners.splice(Number(btn.dataset.del), 1);
                renderShareList();
            });
        });
    }

    // Init events
    function initEvents() {
        $('convValue').addEventListener('input', renderConverter);
        $('convUnit').addEventListener('change', renderConverter);
        $('kaniMode').addEventListener('change', () => {
            populateUnitSelect();
            renderConverter();
            renderAgkkt();
            renderShareList();
        });

        $('copyConvBtn').addEventListener('click', () => {
            const units = getUnits();
            const val = Math.max(0, Number($('convValue').value) || 0);
            const src = units.find((u) => u.id === $('convUnit').value) || units[0];
            const sqft = val * src.sqft;
            const lines = [
                `Land Area Conversion (${val} ${src.en})`,
                '-----------------------------------',
                ...units.map((u) => `${u.en}: ${fmt(sqft / u.sqft, u.id === 'sqft' ? 2 : 4)}`)
            ];
            copyText(lines.join('\n'), 'Conversion summary copied!');
        });
        $('printBtn').addEventListener('click', () => window.print());
        $('resetConvBtn').addEventListener('click', () => {
            $('convValue').value = 1;
            $('convUnit').value = 'shotok';
            renderConverter();
        });

        // Shape buttons
        document.querySelectorAll('[data-shape]').forEach((btn) => {
            btn.addEventListener('click', () => {
                currentShape = btn.dataset.shape;
                document.querySelectorAll('[data-shape]').forEach((b) => b.classList.toggle('active', b === btn));
                renderPlotFields();
                calculatePlot();
            });
        });
        $('plotUnit').addEventListener('change', calculatePlot);
        $('copyPlotBtn').addEventListener('click', () => {
            if (!lastPlotSummary) return showToast('Enter valid plot dimensions first.');
            copyText(lastPlotSummary, 'Plot summary copied!');
        });
        $('resetPlotBtn').addEventListener('click', () => {
            Object.assign(plotInputs, { a: 60, b: 40, c: 55, d: 42, diag: 70, len: 60, wid: 40, s1: 50, s2: 40, s3: 60 });
            renderPlotFields();
            calculatePlot();
        });

        // Hisya
        document.querySelectorAll('[data-hisya-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.hisyaMode;
                document.querySelectorAll('[data-hisya-mode]').forEach((b) => b.classList.toggle('active', b === btn));
                $('hisyaAgkkt').hidden = mode !== 'agkkt';
                $('hisyaDecimal').hidden = mode !== 'decimal';
            });
        });
        ['hisyaTotal', 'hisyaUnit', 'inAna', 'inGonda', 'inKora', 'inKranti', 'inTil'].forEach((id) => {
            $(id).addEventListener('input', () => {
                renderAgkkt();
                renderShareList();
            });
            $(id).addEventListener('change', () => {
                renderAgkkt();
                renderShareList();
            });
        });
        $('addShareBtn').addEventListener('click', () => {
            shareOwners.push({ name: `Owner ${shareOwners.length + 1}`, pct: 0 });
            renderShareList();
        });
        $('splitEqualBtn').addEventListener('click', () => {
            const each = Number((100 / shareOwners.length).toFixed(4));
            shareOwners.forEach((o) => { o.pct = each; });
            renderShareList();
        });
    }

    initTheme();
    initTabs();
    populateUnitSelect();
    initEvents();
    renderConverter();
    renderPlotFields();
    calculatePlot();
    renderAgkkt();
    renderShareList();
})();
