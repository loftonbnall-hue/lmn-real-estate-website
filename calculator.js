const money = value => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(value);
const pct = value => `${new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(value)}%`;
const number = (form,name) => Number(form.elements[name]?.value || 0);

function monthlyPayment(principal,annualRate,years){
  const periods=years*12;
  if(principal<=0)return 0;
  const rate=annualRate/1200;
  if(rate===0)return principal/periods;
  const factor=(1+rate)**periods;
  return principal*rate*factor/(factor-1);
}
function resultMarkup(heading,primary,rows,note){
  return `<p class="calc-result-label">Your estimate</p><h3>${heading}</h3><p class="calc-primary">${primary}</p><dl class="calc-result-list">${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><p class="calc-result-note">${note}</p>`;
}
function bindCalculator(id,calculate){
  const form=document.getElementById(id);
  form.addEventListener('submit',event=>{event.preventDefault();if(form.reportValidity())calculate(form)});
  form.addEventListener('input',()=>{if(form.dataset.calculated==='true'&&form.checkValidity())calculate(form)});
}

bindCalculator('mortgage-calc',form=>{
  const price=number(form,'price'),down=price*number(form,'downPct')/100,loan=price-down;
  const payment=monthlyPayment(loan,number(form,'rate'),number(form,'years'));
  const taxes=number(form,'tax')/12,insurance=number(form,'insurance')/12;
  const housing=payment+taxes+insurance+number(form,'hoa')+number(form,'pmi');
  const hasQuotedClosing=form.elements.closing.value.trim()!=='';
  const closing=hasQuotedClosing?number(form,'closing'):price*number(form,'closingPct')/100;
  const deposit=number(form,'deposit'),credits=number(form,'credits');
  const cash=Math.max(0,down+closing-deposit-credits);
  const omitted=[['tax','property taxes'],['insurance','home insurance'],['hoa','HOA dues'],['pmi','mortgage insurance']].filter(([name])=>form.elements[name].value.trim()==='').map(([,label])=>label);
  const note=`Cash to close is down payment plus the closing cost estimate, less entered deposit and credits. A lender dollar amount overrides the percentage. ${omitted.length?`The monthly total excludes ${omitted.join(', ')} until entered. `:''}${!hasQuotedClosing&&form.elements.closingPct.value.trim()===''?'No closing costs were included because no estimate was entered. ':''}Confirm actual charges and adjustments on your Closing Disclosure.`;
  document.getElementById('mortgage-results').innerHTML=resultMarkup('Estimated monthly cost from your entries',money(housing),[
    ['Principal & interest',money(payment)],['Property tax / month',money(taxes)],['Home insurance / month',money(insurance)],
    ['HOA + mortgage insurance / month',money(number(form,'hoa')+number(form,'pmi'))],['Down payment',money(down)],
    ['Estimated loan amount',money(loan)],['Closing costs used',money(closing)],['Estimated cash to close',money(cash)]
  ],note);
  form.dataset.calculated='true';
});

bindCalculator('tax-calc',form=>{
  const taxable=Math.max(0,number(form,'assessed')-number(form,'exemption'));
  const annual=taxable*number(form,'taxRate')/100;
  document.getElementById('tax-results').innerHTML=resultMarkup('Estimated annual property tax',money(annual),[
    ['Taxable value used',money(taxable)],['Rate entered',pct(number(form,'taxRate'))],['Estimated monthly equivalent',money(annual/12)]
  ],'A local tax bill may use different assessment rules, exemptions, millage, and special assessments. Confirm the taxable value and rate with the local authority.');
  form.dataset.calculated='true';
});

bindCalculator('rental-calc',form=>{
  const price=number(form,'price'),gross=(number(form,'rent')+number(form,'otherIncome'))*12;
  const effective=gross*(1-number(form,'vacancy')/100);
  const management=effective*number(form,'management')/100;
  const operating=number(form,'tax')+number(form,'insurance')+number(form,'repairs')+number(form,'utilities')+number(form,'hoa')*12+number(form,'otherCosts')+management;
  const noi=effective-operating;
  const down=price*number(form,'downPct')/100;
  const debt=monthlyPayment(price-down,number(form,'rate'),number(form,'years'))*12;
  const cashFlow=noi-debt;
  const cashInvested=down+number(form,'closing');
  document.getElementById('rental-results').innerHTML=resultMarkup('Estimated annual cash flow',money(cashFlow),[
    ['Potential gross income',money(gross)],['Collected income after vacancy',money(effective)],['Annual operating expenses',money(operating)],
    ['Net operating income',money(noi)],['Annual mortgage payments',money(debt)],
    ['Gross yield',pct(gross/price*100)],['Net yield before financing',pct(noi/price*100)],
    ['Cash-on-cash return',cashInvested>0?pct(cashFlow/cashInvested*100):'—']
  ],'Net operating income excludes financing. Cash flow includes mortgage payments. Returns exclude income taxes, depreciation, appreciation, sale costs, and costs you did not enter.');
  form.dataset.calculated='true';
});
