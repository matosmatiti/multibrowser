// Выполняется браузером в каждом новом документе профиля до скриптов сайта (в том числе во всплывающих окнах):
// так подмены отпечатка не зависят от того, успела ли программа передать их вкладке.
const {ipcRenderer,webFrame}=require('electron');
try{const src=ipcRenderer.sendSync('mb-fp');if(src)webFrame.executeJavaScript(src)}catch(e){console.error('MultiBrowser preload: '+e.message)}
