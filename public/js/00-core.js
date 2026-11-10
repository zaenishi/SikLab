'use strict';

const COOLDOWN_MS = window.SIKLAB_CONFIG.cooldownMs;
const PC_COUNT = window.SIKLAB_CONFIG.pcCount;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EASE_OVER = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const EASE_IN = 'cubic-bezier(0.55, 0, 1, 0.45)';
const EASE_IO = 'cubic-bezier(0.4, 0, 0.2, 1)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const pickRandom = arr => arr[Math.floor(Math.random() * arr.length)];
