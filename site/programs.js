// The COBOL that is Star Cob, in the order of its tabs. `js` programs run on the CPU and
// keep the rules; the rest run on the graphics card and draw. A `pass` is one layer of the
// picture, drawn in this order.
export const PROGRAMS = [
  { name: "PILOT", js: true, what: "Your ship: its speed, shield, hull and guns, and what each merged commit gives you. Change a VALUE and that item starts over from it." },
  { name: "BOSS", js: true, what: "ORIGIN, the guardian of main, and its shield of 99999. You could shoot it down. Or you could read this." },
  { name: "HULLS", what: "Places every corner of every ship on the screen, and lights each face by the sun." },
  { name: "FACE", what: "Paints one face of a ship, fading it into the fog." },
  { name: "SKY", what: "The sky, the hills and the ground: one long punched card." },
  { name: "SPARKS", what: "Where each spark of an explosion is. CALLed once for each spark." },
  { name: "SPARK", what: "Draws one spark." },
  { name: "SCREEN", what: "Prints the frame like a console of 1993: few colours, dithered, scan lines. Then the instruments." },
];

/** The layers of the picture, from the programs' sources. */
export const passes = (from) => [
  { name: "SKY", pixel: from.SKY, file: "SKY", to: "PLATE" },
  { name: "HULLS", vertex: from.HULLS, vertexFile: "HULLS", pixel: from.FACE, file: "FACE", to: "PLATE", mode: "triangles", count: 288, instances: 192 },
  { name: "SPARKS", vertex: from.SPARKS, vertexFile: "SPARKS", pixel: from.SPARK, file: "SPARK", to: "PLATE", mode: "points", count: 384, blend: "add" },
  { name: "SCREEN", pixel: from.SCREEN, file: "SCREEN" },
];
