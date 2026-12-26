// Fixed educational code candidates; never evaluate user input.
export function candidateA(subtotal, rate) {
  return {total: subtotal + (rate || 0), canPay: true};
}
export function candidateB(subtotal, rate) {
  if (!Number.isFinite(rate) || rate < 0) {
    return {total: null, canPay: false};
  }
  return {total: subtotal + rate, canPay: true};
}
export const candidates={A:candidateA,B:candidateB};
export const fixtures=[
 {id:'valid',ru:'Доставка 350 ₽',en:'Shipping ₽350',rates:[350],expected:{total:2750,canPay:true}},
 {id:'zero',ru:'Бесплатная доставка',en:'Free shipping',rates:[0],expected:{total:2400,canPay:true}},
 {id:'error',ru:'Тариф недоступен',en:'Rate unavailable',rates:[null],expected:{total:null,canPay:false}},
 {id:'changed',ru:'Смена адреса: 350 → 500 ₽',en:'Address changes: ₽350 → ₽500',rates:[350,500],expected:{total:2900,canPay:true}}
];
export function runCandidate(id){
 const fn=candidates[id];if(!Object.hasOwn(candidates,id)||typeof fn!=='function')return [];
 return fixtures.map(f=>{
  let actual;for(const rate of f.rates)actual=fn(2400,rate);
  return {id:f.id,actual,expected:f.expected,pass:actual.total===f.expected.total&&actual.canPay===f.expected.canPay};
 });
}
export const repoFiles=[
 {path:'README.md',ru:'Цель и спецификация: показать доставку и итог в корзине до оплаты. Обработать ошибку тарифа, сохранить корзину.',en:'Goal and specification: show shipping and the total in cart before payment. Handle rate errors and preserve the cart.',code:'flower-shop/\n  checkout.js\n  delivery.js\n  payment.js\n  tests/'},
 {path:'checkout.js',ru:'Владеет итогом и возможностью продолжить оплату. Использует тариф доставки.',en:'Owns the total and payment availability. Uses the shipping rate.',code:'export function cartSummary(subtotal, rate) {\n  // Calculate cart state using delivery rate.\n}'},
 {path:'delivery.js',ru:'Контракт: тариф — неотрицательное число или null, если адрес недоступен.',en:'Contract: a non-negative rate or null if the address is unavailable.',code:'export function getDeliveryRate(address) {\n  // number | null\n}'},
 {path:'payment.js',ru:'Выполняет оплату по разрешённой корзине. Не входит в объём текущей задачи.',en:'Handles payment for an eligible cart. Out of scope for this change.',code:'export function pay(approvedCart) {\n  // Payment integration (not implemented here).\n}'},
 {path:'tests/checkout.test.js',ru:'Проверки расчёта, бесплатной доставки, ошибки тарифа и смены адреса.',en:'Checks calculation, free shipping, rate errors, and address changes.',code:'test("valid rate", ...);\ntest("zero rate", ...);\ntest("rate error", ...);\ntest("address change", ...);'}
];
