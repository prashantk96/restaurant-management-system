import {branch} from './shared.js';
const $=id=>document.getElementById(id);
const url=new URL('index.html',location.href);url.searchParams.set('branch',branch);
$('menuUrl').value=url.href;$('openMenu').href=url.href;
$('whatsappMenu').href='https://wa.me/?text='+encodeURIComponent('View our restaurant menu: '+url.href);
const status=t=>$('qrStatus').textContent=t;
$('copyMenuUrl').onclick=async()=>{try{await navigator.clipboard.writeText(url.href);status('Menu link copied')}catch{ $('menuUrl').select();status('Select and copy the menu link manually')}};
try{
 if(!globalThis.QRCode)throw Error('QR library unavailable');
 new globalThis.QRCode($('menuQr'),{text:url.href,width:256,height:256,colorDark:'#000000',colorLight:'#ffffff',correctLevel:globalThis.QRCode.CorrectLevel.M});
 const source=$('menuQr').querySelector('canvas');if(!source)throw Error('QR canvas unavailable');
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=320;const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,320,320);ctx.drawImage(source,32,32);
 const filename='gradpie-menu-'+branch+'.png';
 const download=()=>{const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=filename;a.click()};
 $('downloadMenuQr').disabled=false;$('downloadMenuQr').onclick=download;
 $('shareMenuQr').disabled=false;$('shareMenuQr').onclick=async()=>{try{const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));const file=new File([blob],filename,{type:'image/png'});if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Restaurant menu',text:url.href});}else{download();status('QR downloaded. Attach it to WhatsApp or another messaging app.')}}catch(e){if(e.name!=='AbortError')status('Sharing failed. Use Download QR instead.')}};
 status('Menu QR ready');
}catch(e){status('QR unavailable: '+e.message+'. You can still share the menu link.')}
