// ui/pin.js — 地図のピンの HTML（見た目は css/components/pin.css）
import { esc, icon, toElement } from './dom.js';

const template = {
  shop: (name) => `<div class="pin" role="img" aria-label="${esc(name)}"><span class="pin__dot"></span></div>`,
  campus: (label) => `<div class="pin-campus"><span class="pin-campus__mark">${icon('campus', 'icon--sm')}</span><span class="pin-campus__label">${esc(label)}</span></div>`,
  user: () => `<div class="pin-user"></div>`,
};

export const createShopPin = (name) => toElement(template.shop(name));
export const createCampusPin = (label) => toElement(template.campus(label));
export const createUserPin = () => toElement(template.user());
