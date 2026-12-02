/* v2 background: Figma "BG" (9389:21304) tilted 3D poster wall, scrolling upward forever.
   The 5-row poster set is rendered twice; the grid slides up by exactly one set's height
   (5 rows × 417.716px) and loops, so the second copy lands where the first started. */
(() => {
  const grid = document.querySelector(".v2-bg__grid");
  if (!grid) return;
  // Figma order, row by row (9 per row). W/N = the two poster widths; number = assets/posters/pNN.jpg.
  const SET = ["W1","N2","N3","N4","W5","N6","N7","N8","N9",
               "W10","N11","N12","W13","N14","N15","N16","N17","N18",
               "W19","N20","N21","W22","N23","N24","W25","N26","W27",
               "W9","W28","N8","N29","W30","N31","N32","W33","N31",
               "N34","W35","N36","N34","W35","N36","W1","N2","N3"]; // last row completed with the first three
  const card = (c) => {
    const n = String(c.slice(1)).padStart(2, "0");
    return `<div class="v2-bg__card${c[0] === "W" ? " is-wide" : ""}"><img src="assets/posters/p${n}.jpg" alt="" decoding="async" /></div>`;
  };
  const html = SET.map(card).join("");
  grid.innerHTML = html + html;
})();
