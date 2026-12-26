// Stable identity is independent of the temporary product title.
// New games require their own ID, content registry and progress namespace.
export const game=Object.freeze({
 id:'product-engineering',
 workingTitle:'ZOE & ZERO',
 version:'0.30.11',
 progressKey:'buildworld.first-playable.v1',
});

export const brandName=locale=>locale==='ru'?'Зои и Зеро':game.workingTitle;
