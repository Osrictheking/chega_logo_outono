/* Cálculo independente da interface, em UTC (milissegundos Unix).
 * Dados: USNO (2025–2028), Time and Date (2029–2035).
 * Estimativa: Jean Meeus, Astronomical Algorithms, 2ª ed., cap. 27;
 * correção de ΔT: https://eclipse.gsfc.nasa.gov/LEcat5/deltatpoly.html
 */
(function (root) {
  "use strict";
  const DAY = 86400000;
  const FIRST_YEAR = 2025;
  const LAST_YEAR = 2100;
  const MINUTE = 60000;
  const published = Object.freeze({
    2025: "2025-03-20T09:01:00Z",
    2026: "2026-03-20T14:46:00Z",
    2027: "2027-03-20T20:25:00Z",
    2028: "2028-03-20T02:17:00Z",
    2029: "2029-03-20T08:02:00Z",
    2030: "2030-03-20T13:51:00Z",
    2031: "2031-03-20T19:41:00Z",
    2032: "2032-03-20T01:21:00Z",
    2033: "2033-03-20T07:22:00Z",
    2034: "2034-03-20T13:17:00Z",
    2035: "2035-03-20T19:02:00Z"
  });

  // Termos periódicos do cap. 27 (amplitude, fase, frequência).
  const periodic = [
    [485,324.96,1934.136], [203,337.23,32964.467], [199,342.08,20.186],
    [182,27.85,445267.112], [156,73.14,45036.886], [136,171.52,22518.443],
    [77,222.54,65928.934], [74,296.72,3034.906], [70,243.58,9037.513],
    [58,119.81,33718.147], [52,297.17,150.678], [50,21.02,2281.226],
    [45,247.54,29929.562], [44,325.15,31555.956], [29,60.93,4443.417],
    [18,155.12,67555.328], [17,288.79,4562.452], [16,198.04,62894.029],
    [14,199.76,31436.921], [12,95.39,14577.848], [12,287.11,31931.756],
    [12,320.81,34777.259], [9,227.73,1222.114], [8,15.45,16859.074]
  ];
  const cosd = degrees => Math.cos(degrees * Math.PI / 180);
  function estimateMarchEquinox(year) {
    const y = (year - 2000) / 1000;
    const mean = 2451623.80984 + 365242.37404 * y + 0.05169 * y ** 2
      - 0.00411 * y ** 3 - 0.00057 * y ** 4;
    const t = (mean - 2451545.0) / 36525;
    const w = 35999.373 * t - 2.47;
    const correction = 1 + 0.0334 * cosd(w) + 0.0007 * cosd(2 * w);
    const sum = periodic.reduce((s,[a,b,c]) => s + a * cosd(b + c * t), 0);
    const jde = mean + (0.00001 * sum) / correction;

    // TT → UT: estimativa de ΔT em segundos, conforme Espenak e Meeus.
    const decimalYear = year + 2.5 / 12;
    const d = decimalYear - 2000;
    const deltaT = decimalYear < 2050
      ? 62.92 + 0.32217 * d + 0.005589 * d ** 2
      : -20 + 32 * ((decimalYear - 1820) / 100) ** 2 - 0.5628 * (2150 - decimalYear);
    const epochMs = (jde - 2440587.5) * DAY - deltaT * 1000;
    return Math.round(epochMs / MINUTE) * MINUTE;
  }
  const memo = new Map();
  function event(year) {
    if (!Number.isInteger(year) || year < FIRST_YEAR - 1 || year > LAST_YEAR) {
      throw new RangeError("Ano fora do intervalo de cálculo.");
    }
    if (!memo.has(year)) {
      const tabulated = Object.prototype.hasOwnProperty.call(published, year);
      memo.set(year, Object.freeze({
        year,
        timestamp: tabulated ? Date.parse(published[year]) : estimateMarchEquinox(year),
        estimated: !tabulated
      }));
    }
    return memo.get(year);
  }
  function stateAt(now = Date.now()) {
    if (!Number.isFinite(now)) throw new RangeError("Data inválida");
    const year = new Date(now).getUTCFullYear();
    if (year < FIRST_YEAR || year > LAST_YEAR) throw new RangeError("Ano fora do intervalo de cálculo.");
    let target = event(year);
    let celebrating = false;
    // As 24 primeiras horas de outono são reservadas à celebração.
    if (now >= target.timestamp) {
      if (now < target.timestamp + DAY) celebrating = true;
      else target = event(year + 1);
    }
    const previous = event(target.year - 1);
    const progress = celebrating ? 100 : Math.max(0, Math.min(100, (now - previous.timestamp) / (target.timestamp - previous.timestamp) * 100));
    const totalSeconds = celebrating ? 0 : Math.max(0, Math.ceil((target.timestamp - now) / 1000));
    return {
      target, previous, celebrating, progress,
      days: Math.floor(totalSeconds / 86400),
      hours: Math.floor(totalSeconds / 3600) % 24,
      minutes: Math.floor(totalSeconds / 60) % 60,
      seconds: totalSeconds % 60
    };
  }
  const api = Object.freeze({ event, stateAt, estimateMarchEquinox, FIRST_YEAR, LAST_YEAR });
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Outono = api;
})(typeof window !== "undefined" ? window : globalThis);
