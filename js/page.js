/* Size tool and enquiry form */
{
  const $ = i => document.getElementById(i), f = $('quote'), msg = $('msg'), to = 'satish.oricca@gmail.com', spec = window.SPEC || {};
  const mats = [['LDPE', .92], ['HDPE', .95]], cols = [['Natural', '#c3cedb', .5], ['White', '#ffffff', 1.2], ['Black', '#15151c', 1.3], ['Blue', '#2f6f9f', 1.1], ['Green', '#5b7f5a', 1.1], ['Yellow', '#d9b84a', 1.2], ['Red', '#a63a4a', 1.1]];
  $('mats').innerHTML = mats.map(([n], i) => `<label><input type="radio" name="mat" id="mat-${i}" value="${i}" ${i ? '' : 'checked'}><span>${n}</span></label>`).join('');
  $('cols').innerHTML = cols.map(([n, c], i) => `<label title="${n}"><input type="radio" name="col" id="col-${i}" value="${i}" ${i == 0 ? 'checked' : ''} aria-label="${n}"><span class="sw"><i style="background:${c}"></i>${n}</span></label>`).join('');
  const val = n => +document.querySelector(`input[name=${n}]:checked`).value;
  const draw = () => {
    const w = +$('c-w').value, l = +$('c-l').value, t = +$('c-t').value, [mn, d] = mats[val('mat')], [cn, c, a] = cols[val('col')];
    Object.assign(spec, { w, l, t, color: c, alpha: a });
    for (const [i, v] of [['w', w + ' cm'], ['l', l + ' cm'], ['t', t + ' micron']]) { $('o-' + i).textContent = v; const e = $('c-' + i); e.style.setProperty('--p', (e.value - e.min) / (e.max - e.min) * 100 + '%'); }
    const g = 2 * w * l * t * 1e-4 * d, k = 1000 / g;
    $('r-g').textContent = (g < 10 ? g.toFixed(1) : Math.round(g)) + ' g'; $('r-k').textContent = k < 10 ? k.toFixed(1) : Math.round(k);
    return `${w} x ${l} cm, ${t} micron, ${mn}, ${cn.toLowerCase()}`;
  };
  document.querySelector('.ctl').addEventListener('input', draw); draw();
  $('use').addEventListener('click', () => { $('q-size').value = draw(); });
  document.querySelectorAll('[data-p]').forEach(a => a.addEventListener('click', () => { f.elements.product.value = a.dataset.p; }));
  const text = () => [['Name', 'name'], ['Company', 'company'], ['Phone', 'phone'], ['Product', 'product'], ['Size, thickness and colour', 'size'], ['Quantity', 'quantity'], ['Notes', 'note']].map(([l, n]) => [l, f.elements[n].value.trim()]).filter(r => r[1]).map(r => r.join(': ')).join('\r\n');
  f.addEventListener('submit', e => { e.preventDefault(); msg.textContent = 'Your email app should open now. If it does not, use Copy enquiry and send it to ' + to + '.'; location.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Enquiry: ' + f.elements.product.value) + '&body=' + encodeURIComponent(text()); });
  $('copy').addEventListener('click', async () => { if (!f.reportValidity()) return; try { await navigator.clipboard.writeText(text()); msg.textContent = 'Enquiry copied. Send it to ' + to + '.'; } catch { msg.textContent = 'Copying was blocked. Please email ' + to + ' or call +91 81400 50504.'; } });
}
