import {config} from './firebase-config.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getFirestore,collection} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
export const ready=Boolean(config.apiKey&&config.projectId);
const app=ready?initializeApp(config):null;
export const db=app?getFirestore(app):null,auth=app?getAuth(app):null;
export const branch=new URLSearchParams(location.search).get('branch')||'demo';
export const dishes=()=>collection(db,'branches',branch,'dishes');
export const sample=[{id:'1',name:'Paneer Tikka',category:'Starters',price:249,description:'Grilled paneer with aromatic spices.',ingredients:'Paneer, yogurt, spices',veg:true,available:true,special:true},{id:'2',name:'Butter Chicken',category:'Main Course',price:349,description:'Chicken in creamy tomato gravy.',ingredients:'Chicken, tomato, cream',veg:false,available:true},{id:'3',name:'Mango Lassi',category:'Drinks',price:129,description:'Refreshing mango yogurt drink.',ingredients:'Mango, yogurt',veg:true,available:true}];
export function node(tag,value){const n=document.createElement(tag);n.textContent=value;return n}
export function card(d){const a=node('article','');if(d.photo&&/^https:\/\//i.test(d.photo)){const i=document.createElement('img');i.src=d.photo;i.alt=d.name;a.append(i)}else{const placeholder=node('div','Food photo unavailable');placeholder.className='dish-image-placeholder';a.append(placeholder)}a.append(node('h2',d.name),node('p',d.category+' · '+(d.veg?'Veg':'Non-veg')+(d.special?' · Special':'')),node('p','₹'+(d.discount??d.price)+(d.discount!=null?' (was ₹'+d.price+')':'')),node('p',d.available?'Available':'Sold out'));a.children[2].className='dish-meta';a.children[3].className='price';a.children[4].className='dish-availability';return a}